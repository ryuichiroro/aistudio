// 視界計算。視点のまわりを 8 方向のくさび形に分け、手前の段から順に、壁の影で「光の通る隙間」を狭めていく。
// マスの中身は知らず、見通せるかは呼び出し側の関数で決める。

/** @typedef {{ x: number, y: number }} Point */

/** 光の通る隙間。傾き（横へのずれ ÷ 奥行き）の範囲で、0 が真正面、1 がくさびの端の斜め @typedef {{ wide: number, narrow: number }} Gap */

/** くさび 8 つ: 奥へ 1 マス進む向き（ahead）と、横へ 1 マスずれる向き（aside） */
const WEDGES = [[0, -1], [1, 0], [0, 1], [-1, 0]].flatMap(([x, y]) => [
  { ahead: { x, y }, aside: { x: -y, y: x } },
  { ahead: { x, y }, aside: { x: y, y: -x } },
]);

/**
 * origin から見えるマスを返す（origin を含む、重複なし、順番は決めない）。見通せないマス（壁など）も、光が届けば見えるマスに含む。
 * 距離は円形（dx² + dy² ≤ radius²）。範囲外の扱いは isTransparent に任せる（範囲外で false を返すとよい）。
 * @param {Point} origin 視点
 * @param {number} radius 見える距離（0 以上の有限の数）
 * @param {(p: Point) => boolean} isTransparent そのマスの向こうを見通せるか
 * @returns {Point[]}
 */
export function computeFov(origin, radius, isTransparent) {
  if (!Number.isFinite(radius) || radius < 0) throw new RangeError(`computeFov: radius は 0 以上の有限の数 (${radius})`);
  const reach = Math.floor(radius);
  const width = reach * 2 + 1;
  const lit = new Uint8Array(width * width);
  const cells = [{ x: origin.x, y: origin.y }];
  lit[reach * width + reach] = 1;

  for (const { ahead, aside } of WEDGES) {
    /** @type {Gap[]} */
    let gaps = [{ wide: 1, narrow: 0 }];
    for (let depth = 1; depth <= reach && gaps.length > 0; depth++) {
      /** 次の段まで届く隙間 @type {Gap[]} */
      const open = [];
      for (const gap of gaps) {
        let wide = gap.wide;
        let shaded = false;
        // 横のずれが大きいマスから正面へ。マスは手前の角から奥の角までの傾き（inner〜outer）をふさぐ
        for (let shift = depth; shift >= 0; shift--) {
          const inner = (shift - 0.5) / (depth + 0.5);
          const outer = (shift + 0.5) / (depth - 0.5);
          if (inner > gap.wide) continue;
          if (outer < gap.narrow) break;
          const dx = ahead.x * depth + aside.x * shift;
          const dy = ahead.y * depth + aside.y * shift;
          const p = { x: origin.x + dx, y: origin.y + dy };
          const at = (dy + reach) * width + dx + reach;
          if (lit[at] === 0 && dx * dx + dy * dy <= radius * radius) {
            lit[at] = 1;
            cells.push(p);
          }
          if (depth === reach) continue; // いちばん奥の段は、影を次へ渡さない
          if (isTransparent(p)) {
            shaded = false;
            continue;
          }
          if (!shaded && wide >= outer) open.push({ wide, narrow: outer });
          wide = inner;
          shaded = true;
        }
        if (!shaded) open.push({ wide, narrow: gap.narrow });
      }
      gaps = open;
    }
  }
  return cells;
}
