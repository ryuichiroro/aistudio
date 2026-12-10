// マップ上の通行判定（GD 3 章の角抜け禁止を含む）。
import { delta, inBounds, isDiagonal, step, toIndex } from "@kit/grid";
import { TILE, WALKABLE_TILES } from "../data/dungeon.js";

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
 * from から dir へ 1 マス進めるか。斜めは角を挟む 2 マスのどちらかが通れなければ不可。
 * @param {DungeonMap} map
 * @param {Point} from
 * @param {Dir} dir
 * @returns {boolean}
 */
export function canMove(map, from, dir) {
  if (!isWalkable(map, step(from, dir))) return false;
  if (!isDiagonal(dir)) return true;
  const d = delta(dir);
  return isWalkable(map, { x: from.x + d.x, y: from.y }) && isWalkable(map, { x: from.x, y: from.y + d.y });
}
