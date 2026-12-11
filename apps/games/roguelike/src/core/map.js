// マップ上の通行判定（GD 3 章の角抜け禁止を含む）。
import { inBounds, step, toIndex } from "@kit/grid";
import { SEE_THROUGH_TILES, TILE, WALKABLE_TILES } from "../data/dungeon.js";

/** @typedef {import("./dungeon.js").DungeonMap} DungeonMap */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("@kit/grid").Dir} Dir */

/**
 * 座標のマスの種類。範囲外は壁。
 * @param {DungeonMap} map
 * @param {Point} p
 * @returns {number}
 */
export function tileAt(map, p) {
  return inBounds(p, map.width, map.height) ? map.tiles[toIndex(p, map.width)] : TILE.wall;
}

/**
 * そのマスに立てるか。
 * @param {DungeonMap} map
 * @param {Point} p
 * @returns {boolean}
 */
export function isWalkable(map, p) {
  return WALKABLE_TILES.includes(tileAt(map, p));
}

/**
 * そのマスを視線が通るか（床・階段・通れない飾り）。
 * @param {DungeonMap} map
 * @param {Point} p
 * @returns {boolean}
 */
export function isSeeThrough(map, p) {
  return SEE_THROUGH_TILES.includes(tileAt(map, p));
}

/**
 * from から dir へ 1 マス進めるか。斜めは角を挟む 2 マスのどちらかが通れなければ不可。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {Dir} dir
 * @returns {boolean}
 */
export function canMove(map, from, dir) {
  return canStep(map, from, step(from, dir));
}

/**
 * 隣のマス to へ 1 歩進めるか（canMove の座標版。@kit/pathfinding の canPass に使う）。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {Point} to
 * @returns {boolean}
 */
export function canStep(map, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1 || !isWalkable(map, to)) return false;
  if (dx === 0 || dy === 0) return true;
  return isWalkable(map, { x: to.x, y: from.y }) && isWalkable(map, { x: from.x, y: to.y });
}
