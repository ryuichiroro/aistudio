# @kit/fx

- 曲線（t は 0〜1 の経過の割合、どれも純粋関数）
  - `progress(start, duration, now): number` … 経過の割合（0〜1 に収める。duration ≤ 0 は 1）
  - `easeOut(t): number` … 減速する補間
  - `shakeOffset(t, amplitude, frequency = 6): { x, y }` … 画面揺れのずれ（終わりで 0）
  - `impactOffset(t, amplitude, angle): { x, y }` … 指定方向へ一度ずれて戻る揺れ
  - `flashAlpha(t, peak): number` … フラッシュの不透明度（peak → 0）
  - `blinkOn(t, times): boolean` … 点滅が点いているか（times 回）
  - `lungeOffset(t, dx, dy, distance): { x, y }` … 踏み込んで戻るずれ（半分で最大）
  - `popupState(t, rise, fadeFrom = 0.6): { dy, alpha }` … 数字のポップアップ（上へ浮かんで消える）
  - `particles(seed, count, t, distance): { x, y, alpha, size }[]` … 飛び散る粒（seed が同じなら同じ）
  - `spray(seed, count, t, dx, dy, distance): { x, y, alpha, size }[]` … 向き (dx, dy) へ吹き出して落ちるしぶき（向きが 0 なら全方向）
  - `glowState(t): { radius, alpha }` … 光るエフェクト（広がる半径の割合と明るさ）
- `createTimeline<T>()` … 演出の並び
  - `add(data, duration, now, { delay?, speed? }?)` … speed は早送りの倍率（長さと遅れを 1/speed）
  - `remove(match)` … match(data) が真のものを取り除く（始まる前のものも）
  - `active(now): { data, t }[]` … 始まっていて終わっていないもの（足した順） / `busy(now, match?)`（始まる前も含めて残っているか。match で絞れる） / `clear()`
- `reduceMotion(spec, reduced, { strength, durationScale }): spec` … 「動きを減らす」設定なら amplitude・peak を弱め、duration を短く、times を 1 に
- `createHitStop()` … `add(start, duration)` で停止を登録し、`time(now)` で盤面を描く時刻を取得（時刻順に呼ぶ）。`clear()` で解除
- `drawTaper(ctx, { angle, start, end, width, unit, peak? })` … 先端の尖ったドットの筋や帯。`peak` は一番太い位置（0〜1 未満）
- `drawSparks(ctx, { seed, count, t, distance, size, alpha, colors }): number` … 原点から飛ぶ四角い火花。戻り値は粒の数

## 例
```js
import { createTimeline, lungeOffset } from "@kit/fx";
const tl = createTimeline();
tl.add({ kind: "lunge", dx: 1, dy: 0 }, 160, performance.now());
for (const { data, t } of tl.active(performance.now())) {
  const o = lungeOffset(t, data.dx, data.dy, 4); // o.x, o.y だけずらして描く
}
```

## メモ
- 位置・時間・強さは呼び出し側が渡す。Canvas に描く関数は `fillStyle` と `globalAlpha` を呼び出し側の `save` / `restore` で囲む
- DOM・時計を使わない。now は呼び出し側が渡す（テストでは数値で）
