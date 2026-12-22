# @kit/rng

- `createRng(seed: number): Rng` … シード付き乱数。同じ seed で同じ列
- `rng.float(): number` … [0, 1)
- `rng.int(min, max): number` … min〜max の整数（両端を含む）
- `rng.pick(items): T` … 1 つ選ぶ（空配列は RangeError）
- `rng.shuffle(items): T[]` … 並べ替えた新しい配列（元は変えない）
- `rng.chance(p): boolean` … 確率 p で true
- `rng.getState(): number` / `rng.setState(n)` … 状態の取得・復元。`createRng(rng.getState())` でも続きから再開できる

## 例
```js
import { createRng } from "@kit/rng";
const rng = createRng(state.rngState);
const n = rng.int(1, 6);
const next = { ...state, rngState: rng.getState() };
```

## メモ
- アルゴリズムは mulberry32（Tommy Ettinger 作、CC0 1.0。出典は src/index.js）。状態は 32bit 符号なし整数 1 つなので JSON にそのまま入る
- `Math.random` は使わない。純粋なロジックからも呼べる
