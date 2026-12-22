# @kit/storage

- `createStore({ key, version, defaults, validate?, migrate?, storage? }): Store<T>` … 1 つのキーをバージョン付きで読み書きする
  - `store.load(): T` … 保存された値。ない・壊れた JSON・直せないバージョン・`validate` が false・保存先がない/例外を出すときは `defaults` の複製
  - `store.save(value): boolean` … 保存できたら true。できなければ false（例外は出さない）
  - `migrate(data, from)` … 前のバージョン from の値を今の形に直して返す（そのあと `validate`）。新しいバージョンの値には使わない
  - `storage` の既定は `globalThis.localStorage`。テストでは `getItem`/`setItem` を持つ物を渡す
- `moveKeys({ keys, doneKey, storage? }): StorageLike` … 保存キーの名前を変えたとき、旧キーの値を新キーへ 1 回だけ写す。`keys` は `{ 新キー: 旧キー }`
  - どの保存を読むよりも前に呼び、返った保存先を `createStore` の `storage` に渡す
  - 旧キーは消さず、新キーに値があれば上書きしない。済んだら `doneKey` に印を付け、二度と写さない
  - 失敗したら写した分を片付け、その回は旧キーを読み書きする保存先を返す（次の起動でやり直す）。例外は出さない

## 例
```js
import { createStore } from "@kit/storage";
const isScores = (v) => Array.isArray(v) && v.every((n) => typeof n === "number");
const scores = createStore({ key: "game.scores", version: 1, defaults: [], validate: isScores });
scores.save([...scores.load(), 120].sort((a, b) => b - a).slice(0, 5));
```

## メモ
- 保存形式は `{"v": version, "data": value}` の JSON。形を変えたら version を上げる（古いデータは `migrate` がなければ既定値に戻る）
- 値は JSON にできるもの（関数・Map・Set・undefined は入らない）
