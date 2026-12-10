# @kit/storage

- `createStore({ key, version, defaults, validate?, storage? }): Store<T>` … 1 つのキーをバージョン付きで読み書きする
  - `store.load(): T` … 保存された値。ない・壊れた JSON・バージョン違い・`validate` が false・保存先がない/例外を出すときは `defaults` の複製
  - `store.save(value): boolean` … 保存できたら true。できなければ false（例外は出さない）
  - `storage` の既定は `globalThis.localStorage`。テストでは `getItem`/`setItem` を持つ物を渡す

## 例
```js
import { createStore } from "@kit/storage";
const isScores = (v) => Array.isArray(v) && v.every((n) => typeof n === "number");
const scores = createStore({ key: "game.scores", version: 1, defaults: [], validate: isScores });
scores.save([...scores.load(), 120].sort((a, b) => b - a).slice(0, 5));
```

## メモ
- 保存形式は `{"v": version, "data": value}` の JSON。形を変えたら version を上げる（古いデータは既定値に戻る）
- 値は JSON にできるもの（関数・Map・Set・undefined は入らない）
