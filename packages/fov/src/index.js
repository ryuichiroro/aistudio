// 視界計算（再帰シャドウキャスティング）。マスの中身は知らず、見通せるかは呼び出し側の関数で決める。

/** @typedef {{ x: number, y: number }} Point */

/** 8 つの八分円への座標変換 [xx, xy, yx, yy] */
const OCTANTS = Object.freeze([
  [1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1],
  [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0], [1, 0, 0, -1],
]);

/**
 * origin から見えるマスを返す（origin を含む、重複なし）。見通せないマス（壁など）も、光が届けば見えるマスに含む。
 * 距離は円形（dx² + dy² ≤ radius²）。範囲外の扱いは isTransparent に任せる（範囲外で false を返すとよい）。
 * @param {Point} origin 視点
 * @param {number} radius 見える距離（0 以上の有限の数）
 * @param {(p: Point) => boolean} isTransparent そのマスの向こうを見通せるか
 * @returns {Point[]}
 */
export function computeFov(origin, radius, isTransparent) {
  if (!Number.isFinite(radius) || radius < 0) throw new RangeError(`computeFov: radius は 0 以上の有限の数 (${radius})`);
  const reach = Math.floor(radius);
  const side = reach * 2 + 1;
  const marked = new Uint8Array(side * side);
  /** @type {Point[]} */
  const seen = [];
  /** @param {number} x @param {number} y */
  const mark = (x, y) => {
    const i = (y - origin.y + reach) * side + (x - origin.x + reach);
    if (marked[i] === 1) return;
    marked[i] = 1;
    seen.push({ x, y });
  };
  const r2 = radius * radius;
  mark(origin.x, origin.y);

  /**
   * 1 つの八分円を row 行目から、傾き start〜end の範囲で照らす。
   * @param {number} row
   * @param {number} start
   * @param {number} end
   * @param {readonly number[]} t
   */
  const castLight = (row, start, end, t) => {
    if (start < end) return;
    const [xx, xy, yx, yy] = t;
    let newStart = 0;
    for (let j = row; j <= radius; j++) {
      let blocked = false;
      for (let dx = -j, dy = -j; dx <= 0; dx++) {
        const leftSlope = (dx - 0.5) / (dy + 0.5);
        const rightSlope = (dx + 0.5) / (dy - 0.5);
        if (start < rightSlope) continue;
        if (end > leftSlope) break;
        const p = { x: origin.x + dx * xx + dy * xy, y: origin.y + dx * yx + dy * yy };
        if (dx * dx + dy * dy <= r2) mark(p.x, p.y);
        const opaque = !isTransparent(p);
        if (blocked) {
          if (opaque) { newStart = rightSlope; continue; }
          blocked = false;
          start = newStart;
        } else if (opaque && j < radius) {
          blocked = true;
          castLight(j + 1, start, leftSlope, t);
          newStart = rightSlope;
        }
      }
      if (blocked) break;
    }
  };

  for (const t of OCTANTS) castLight(1, 1, 0, t);
  return seen;
}
