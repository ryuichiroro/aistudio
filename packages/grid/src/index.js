// 2 次元グリッドの座標・8 方向・距離・範囲判定。マスの中身は知らない。

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {"n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw"} Dir */

/** 8 方向の名前（北から時計回り）。y は下向きが正 */
export const DIRECTIONS = /** @type {readonly Dir[]} */ (
  Object.freeze(["n", "ne", "e", "se", "s", "sw", "w", "nw"])
);

/** @type {Readonly<Record<Dir, Readonly<Point>>>} */
const DELTAS = Object.freeze({
  n: Object.freeze({ x: 0, y: -1 }),
  ne: Object.freeze({ x: 1, y: -1 }),
  e: Object.freeze({ x: 1, y: 0 }),
  se: Object.freeze({ x: 1, y: 1 }),
  s: Object.freeze({ x: 0, y: 1 }),
  sw: Object.freeze({ x: -1, y: 1 }),
  w: Object.freeze({ x: -1, y: 0 }),
  nw: Object.freeze({ x: -1, y: -1 }),
});

/**
 * 値が 8 方向の名前かどうか。
 * @param {unknown} value
 * @returns {value is Dir}
 */
export function isDir(value) {
  return typeof value === "string" && Object.hasOwn(DELTAS, value);
}

/**
 * 方向の移動量（例: "ne" → { x: 1, y: -1 }）。
 * @param {Dir} dir
 * @returns {Readonly<Point>}
 */
export function delta(dir) {
  return DELTAS[dir];
}

/**
 * 斜め方向かどうか。
 * @param {Dir} dir
 * @returns {boolean}
 */
export function isDiagonal(dir) {
  const d = DELTAS[dir];
  return d.x !== 0 && d.y !== 0;
}

/**
 * dir へ steps マス進んだ座標（新しいオブジェクト）。
 * @param {Point} p
 * @param {Dir} dir
 * @param {number} [steps=1]
 * @returns {Point}
 */
export function step(p, dir, steps = 1) {
  const d = DELTAS[dir];
  return { x: p.x + d.x * steps, y: p.y + d.y * steps };
}

/**
 * 2 点が同じ座標か。
 * @param {Point} a
 * @param {Point} b
 * @returns {boolean}
 */
export function equals(a, b) {
  return a.x === b.x && a.y === b.y;
}

/**
 * チェビシェフ距離（8 方向移動での最短手数）。
 * @param {Point} a
 * @param {Point} b
 * @returns {number}
 */
export function chebyshev(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/**
 * 0 ≤ x < width かつ 0 ≤ y < height か。
 * @param {Point} p
 * @param {number} width
 * @param {number} height
 * @returns {boolean}
 */
export function inBounds(p, width, height) {
  return p.x >= 0 && p.y >= 0 && p.x < width && p.y < height && Number.isInteger(p.x) && Number.isInteger(p.y);
}

/**
 * 行優先の 1 次元配列での添字（y * width + x）。
 * @param {Point} p
 * @param {number} width
 * @returns {number}
 */
export function toIndex(p, width) {
  return p.y * width + p.x;
}

/**
 * 添字から座標に戻す（toIndex の逆）。
 * @param {number} index
 * @param {number} width
 * @returns {Point}
 */
export function fromIndex(index, width) {
  return { x: index % width, y: Math.floor(index / width) };
}

/**
 * 隣接 8 マスの座標（範囲外も含む。必要なら inBounds で絞る）。
 * @param {Point} p
 * @returns {Point[]}
 */
export function neighbors8(p) {
  return DIRECTIONS.map((dir) => step(p, dir));
}
