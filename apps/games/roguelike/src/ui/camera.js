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
 * pos のマスの中心を、マップの端でも常に表示領域の中央に置く（GD 26.4。マップの外は負の値や大きな値になり、盤面は暗い色で塗る）。
 * @param {number} pos 中心にしたいマス
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 * @param {number} view 表示領域の大きさ（デバイスピクセル）
 * @returns {number} 整数
 */
export function scrollOffset(pos, cell, view) {
  return Math.round(pos * cell + cell / 2 - view / 2);
}

/**
 * 盤面に入るマスの範囲（マップの中に切り詰める。両端を含む）。盤面の描画で、画面の外のマスを調べないために使う。
 * @param {{ x: number, y: number }} center 真ん中のマス
 * @param {number} mapWidth
 * @param {number} mapHeight
 * @param {number} cols 盤面に入る横のマス数（端の欠けたマスを含めて切り上げ）
 * @param {number} rows 盤面に入る縦のマス数
 * @returns {{ x0: number, y0: number, x1: number, y1: number }} 入るマスがなければ x0 > x1 か y0 > y1
 */
export function boardRange(center, mapWidth, mapHeight, cols, rows) {
  const hx = Math.ceil(cols / 2);
  const hy = Math.ceil(rows / 2);
  return {
    x0: Math.max(0, center.x - hx), x1: Math.min(mapWidth - 1, center.x + hx),
    y0: Math.max(0, center.y - hy), y1: Math.min(mapHeight - 1, center.y + hy),
  };
}
