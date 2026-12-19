// 突き合わせの基準: 速くする前の素直な実装。速い版の結果がこれと完全に同じことをテストで確かめる。使うのはテストだけ。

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
  /** @type {Map<string, Point>} */
  const seen = new Map();
  /** @param {number} x @param {number} y */
  const mark = (x, y) => { seen.set(`${x},${y}`, { x, y }); };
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
  return [...seen.values()];
}
