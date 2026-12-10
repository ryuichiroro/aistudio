# @kit/grid

- 型: `Point = { x, y }`、`Dir = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw"`（y は下向きが正）
- `DIRECTIONS: readonly Dir[]` … 8 方向（北から時計回り）
- `isDir(value): boolean` / `delta(dir): Point` / `isDiagonal(dir): boolean`
- `step(p, dir, steps = 1): Point` … 進んだ座標（新しいオブジェクト）
- `equals(a, b): boolean` / `chebyshev(a, b): number` … 8 方向での距離
- `inBounds(p, width, height): boolean` … 0 ≤ x < width, 0 ≤ y < height の整数か
- `toIndex(p, width): number` / `fromIndex(i, width): Point` … 行優先の 1 次元配列との変換
- `neighbors8(p): Point[]` … 隣接 8 マス（範囲外も含む）

## 例
```js
import { step, inBounds, toIndex } from "@kit/grid";
const next = step(player, "ne");
if (inBounds(next, w, h) && tiles[toIndex(next, w)] === FLOOR) { /* 移動 */ }
```

## メモ
- マスの中身（壁・床など）は知らない。通れるかの判断は使う側で行う
- 方向は文字列なので、アクションや状態に入れてもそのまま JSON にできる
