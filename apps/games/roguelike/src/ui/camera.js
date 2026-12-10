// 盤面の拡大率とスクロール位置の計算（DOM を使わない）。単位はデバイスピクセル。

/**
 * 盤面の拡大率: 表示領域の短い辺に minCells マス入る最大の整数倍（1〜maxScale）。
 * @param {number} width 表示領域の幅（デバイスピクセル）
 * @param {number} height 表示領域の高さ（デバイスピクセル）
 * @param {number} sprite 1 マスの絵の大きさ（ドット）
 * @param {number} minCells 短い辺に見せたい最小のマス数
 * @param {number} maxScale 拡大率の上限（1 以上）
 * @returns {number} 1 以上の整数
 */
export function fitScale(width, height, sprite, minCells, maxScale) {
  const s = Math.floor(Math.min(width, height) / (minCells * sprite));
  return Math.max(1, Math.min(Math.floor(maxScale), s));
}

/**
 * 1 方向のスクロール位置（表示領域の左端 / 上端が、マップの何ピクセル目か）。
 * pos のマスの中心を表示領域の中央に置き、マップの外を見せないように寄せる。マップが表示領域より小さければ中央に置く（負の値）。
 * @param {number} pos 中心にしたいマス
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 * @param {number} view 表示領域の大きさ（デバイスピクセル）
 * @param {number} total マップのマス数
 * @returns {number} 整数
 */
export function scrollOffset(pos, cell, view, total) {
  const mapSize = total * cell;
  if (mapSize <= view) return Math.floor((mapSize - view) / 2);
  const centered = Math.round(pos * cell + cell / 2 - view / 2);
  return Math.max(0, Math.min(mapSize - view, centered));
}
