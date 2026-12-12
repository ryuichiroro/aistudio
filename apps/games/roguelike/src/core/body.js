// 体の大きさ（GD 51 章）: 大物の敵は 2×2 の 4 マスを占める。x・y は左上のマス、size は一辺（なければ 1）。位置の計算だけで、state は知らない。
import { DIRECTIONS, delta, toIndex } from "@kit/grid";
import { canStep, isWalkable } from "./map.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {{ x: number, y: number, size?: number }} Body 駒か、ただのマス（size がなければ 1 マス） */

/**
 * 一辺のマス数。
 * @param {Body} b
 * @returns {number}
 */
export function sizeOf(b) {
  return b.size ?? 1;
}

/**
 * 体が占めるマス（上の行・左から）。
 * @param {Body} b
 * @returns {Point[]}
 */
export function cellsOf(b) {
  const n = sizeOf(b);
  /** @type {Point[]} */
  const out = [];
  for (let y = b.y; y < b.y + n; y++) for (let x = b.x; x < b.x + n; x++) out.push({ x, y });
  return out;
}

/**
 * マス p が体の中か。
 * @param {Body} b
 * @param {Point} p
 * @returns {boolean}
 */
export function covers(b, p) {
  const n = sizeOf(b);
  return p.x >= b.x && p.x < b.x + n && p.y >= b.y && p.y < b.y + n;
}

/**
 * いちばん近いマスどうし（from は a、to は b の中）。
 * @param {Body} a
 * @param {Body} b
 * @returns {{ from: Point, to: Point }}
 */
export function contact(a, b) {
  const to = { x: clamp(a.x, b.x, sizeOf(b)), y: clamp(a.y, b.y, sizeOf(b)) };
  return { from: { x: clamp(to.x, a.x, sizeOf(a)), y: clamp(to.y, a.y, sizeOf(a)) }, to };
}

/** v を start から n マスの範囲に収める @param {number} v @param {number} start @param {number} n */
function clamp(v, start, n) {
  return Math.min(start + n - 1, Math.max(start, v));
}

/**
 * 体どうしの距離（チェビシェフ）。となり合えば 1、重なれば 0。どちらも 1 マスなら普通のマスの距離。
 * @param {Body} a
 * @param {Body} b
 * @returns {number}
 */
export function distance(a, b) {
  const { from, to } = contact(a, b);
  return Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
}

/**
 * a から見た b の向き（縦横それぞれ −1・0・1。横に並んでいれば縦は 0）。
 * @param {Body} a
 * @param {Body} b
 * @returns {Point}
 */
export function bearing(a, b) {
  const { from, to } = contact(a, b);
  return { x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) };
}

/**
 * 体の真ん中（演出の位置。4 マスなら .5 が付く）。
 * @param {Body} b
 * @returns {Point}
 */
export function centerOf(b) {
  const d = (sizeOf(b) - 1) / 2;
  return { x: b.x + d, y: b.y + d };
}

/**
 * 体のどこかのマスが、マスの番号の集まり（見えているマスなど）に入っているか。
 * @param {Set<number>} set
 * @param {Body} b
 * @param {number} width マップの幅
 * @returns {boolean}
 */
export function inCells(set, b, width) {
  return sizeOf(b) === 1 ? set.has(toIndex(b, width)) : cellsOf(b).some((p) => set.has(toIndex(p, width)));
}

/**
 * 体 b にくっつく、一辺 size の体の置き場所（左上のマス）。8 方向の順に並べ、そのあとに残りのずれた位置。
 * @param {Body} b
 * @param {number} [size]
 * @returns {Point[]}
 */
export function around(b, size = 1) {
  const n = sizeOf(b);
  /** @param {number} v @param {number} at */
  const edge = (v, at) => (v < 0 ? at - size : v > 0 ? at + n : at);
  const out = DIRECTIONS.map((d) => ({ x: edge(delta(d).x, b.x), y: edge(delta(d).y, b.y) }));
  if (n === 1 && size === 1) return out;
  for (let y = b.y - size; y <= b.y + n; y++) {
    for (let x = b.x - size; x <= b.x + n; x++) {
      const ring = x === b.x - size || x === b.x + n || y === b.y - size || y === b.y + n;
      if (ring && !out.some((p) => p.x === x && p.y === y)) out.push({ x, y });
    }
  }
  return out;
}

/**
 * a から b へ手が届くか（となり合っていて、壁の角を挟まない）。
 * @param {DungeonMap} map
 * @param {Body} a
 * @param {Body} b
 * @returns {boolean}
 */
export function canReach(map, a, b) {
  if (distance(a, b) !== 1) return false;
  const to = cellsOf(b);
  return cellsOf(a).some((p) => to.some((q) => canStep(map, p, q)));
}

/**
 * 体ごと、となりの to（左上のマス）へ 1 歩進めるか。1 マスなら canStep と同じ。駒は見ない。
 * @param {DungeonMap} map
 * @param {Body} b
 * @param {Point} to
 * @returns {boolean}
 */
export function canStepBody(map, b, to) {
  if (sizeOf(b) === 1) return canStep(map, b, to);
  const dx = to.x - b.x;
  const dy = to.y - b.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) return false;
  /** @param {number} x @param {number} y */
  const fits = (x, y) => cellsOf({ x, y, size: b.size }).every((p) => isWalkable(map, p));
  return fits(to.x, to.y) && (dx === 0 || dy === 0 || (fits(to.x, b.y) && fits(b.x, to.y)));
}
