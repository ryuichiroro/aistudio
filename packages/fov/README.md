# @kit/fov

- `computeFov(origin: Point, radius: number, isTransparent: (p: Point) => boolean): Point[]` … origin から見えるマス（origin を含む、重複なし）
  - 8 方向のくさび形に分け、壁の影で光の通る隙間を手前から狭めていく。距離は円形（dx² + dy² ≤ radius²）
  - 見通せないマス（壁など）も光が届けば結果に含む。その向こうは見えない
  - radius は 0 以上の有限の数（それ以外は RangeError）

## 例
```js
import { computeFov } from "@kit/fov";
const visible = computeFov(player, 8, (p) => inBounds(p, w, h) && tiles[toIndex(p, w)] !== WALL);
```

## メモ
- マスの中身は知らない。範囲外の判定も isTransparent で行う（範囲外は false を返す）
- 結果は `Point` の配列で、順番は決めていない。集合として使うなら呼び出し側で添字や文字列キーに変える
