# @kit/pixel

- 型: `Pixmap = readonly string[]`（1 行 1 文字列、1 文字 = 1 ドットの記号、全行同じ長さ）、`Palette = Record<string, string | null>`（記号 → CSS の色、null は透明）
- `checkSprite(rows, palette): string[]` … 問題の一覧（行なし・行の長さ違い・パレットにない記号）。問題なしなら `[]`
- `spriteSize(rows): { width, height }`
- `toColors(rows, palette): (string | null)[][]` … `[y][x]` の色。問題があれば Error
- `swapPalette(base, overrides): Palette` … 一部の記号の色を差し替えた新しいパレット（色違い・暗い版）
- `drawSprite(ctx, rows, palette, { x, y, scale }?)` … ctx に scale 倍（1 以上の整数）でぼかさず描く。ctx は `fillStyle` と `fillRect` があればよい
- `createSpriteCanvas(rows, palette, scale?): HTMLCanvasElement` … 下ごしらえ済みの canvas（ブラウザ専用）
- `pickFrame(frames, timeMs, frameMs): T` … 時刻からコマを選ぶ（frameMs ごとに次へ、最後の次は最初）
- `flipX(rows): Pixmap` … 左右反転した絵（右向きから左向きを作る）
- `composeLayers(layers, blank?): { rows, palette }` … `Layer = { rows, palette, x?, y? }` を順に重ねた 1 枚（最初が土台で大きさを決める、はみ出しは切る、透明は下を残す、同じ記号で色が違えば Error）
- `attachLayer(art, anchor): Layer` … 取り付け位置 `Anchor = { x, y, pose? }` に、付ける側の絵 `Attachment = { palette, poses: { default, [pose]: { rows, pivot } } }` の付け根を合わせて置く
- `outlineOutside(rows, palette, color): { rows, palette }` … 外側にだけ 1 ドットの輪郭を付けた絵。四方が 1 ドットずつ広がる。囲まれた穴には線を足さない

## 例
```js
import { drawSprite, swapPalette, pickFrame } from "@kit/pixel";
const palette = { ".": null, o: "#222", w: "#fff" };
const blink = [[".oo.", "owwo"], [".oo.", "oooo"]];
const shiny = swapPalette(palette, { w: "#f8c" });
drawSprite(ctx, pickFrame(blink, performance.now(), 500), shiny, { x: 32, y: 0, scale: 4 });
```

## メモ
- 何の絵かは知らない。絵とパレットは使う側（アプリの data）が持つ
- 記号は 1 文字（サロゲートペアも 1 文字として数える）。透明の記号は決めていないので、パレットで null にする
- 拡大した canvas を CSS でさらに広げるときは `image-rendering: pixelated` を指定する
