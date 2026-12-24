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

/** @typedef {{ x: number, y: number }} Offset スクロール位置（デバイスピクセル） */

/**
 * 見渡しているときのスクロール位置（GD 251 章）。つかんだ地図が指に付いてくる向きにずらし、見つけてあるマスの端が画面の端に来たら止める。
 * 端の中でも、見つけてあるマスが 1 つも入らない所（L 字に見つけた角など）へは行かず、元の位置へ向けて、入る所まで戻す。
 * @param {{ seen: ArrayLike<number>, map: { width: number, height: number } }} state
 * @param {Offset} base 主人公が中心のときの位置
 * @param {Offset} drag つかんで動かした量
 * @param {number} cell 1 マスの大きさ
 * @param {{ width: number, height: number }} view 表示領域
 * @returns {Offset} 整数
 */
export function lookOffset({ seen, map }, base, drag, cell, view) {
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    if (seen[y * map.width + x] !== 1) continue;
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x);
    box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
  }
  if (box.x0 > box.x1) return base;
  /** 元の位置は、いつも範囲の中に入れる */
  const clamp = (/** @type {number} */ to, /** @type {number} */ from, /** @type {number} */ low, /** @type {number} */ high) => Math.max(Math.min(from, low), Math.min(Math.max(from, high), to));
  const goal = {
    x: clamp(base.x - drag.x, base.x, box.x0 * cell, (box.x1 + 1) * cell - view.width),
    y: clamp(base.y - drag.y, base.y, box.y0 * cell, (box.y1 + 1) * cell - view.height),
  };
  const shows = (/** @type {Offset} */ at) => {
    for (let y = Math.max(0, Math.floor(at.y / cell)); y < Math.min(map.height, (at.y + view.height) / cell); y++) {
      for (let x = Math.max(0, Math.floor(at.x / cell)); x < Math.min(map.width, (at.x + view.width) / cell); x++) if (seen[y * map.width + x] === 1) return true;
    }
    return false;
  };
  const steps = Math.ceil(Math.hypot(goal.x - base.x, goal.y - base.y) / cell);
  for (let i = steps; i > 0; i--) {
    const at = { x: Math.round(base.x + ((goal.x - base.x) * i) / steps), y: Math.round(base.y + ((goal.y - base.y) * i) / steps) };
    if (shows(at)) return at;
  }
  return base;
}
