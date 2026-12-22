// 指で押したマスの選び直し（GD 17.2）: 歩けない所を押しても、すぐ近くに歩けるマスがあれば、そこを押したことにする。DOM を使わない。
import { inBounds, toIndex } from "@kit/grid";
import { visibleMonsterAt } from "../core/command.js";
import { isWalkable } from "../core/map.js";
import { TOUCH } from "../data/view.js";

/** @typedef {import("@kit/grid").Point} Point */

/** 押した位置からマスの端までの距離（マス単位。中なら 0） @param {Point} at @param {Point} cell */
const gap = (at, cell) => Math.hypot(Math.max(cell.x - at.x, 0, at.x - cell.x - 1), Math.max(cell.y - at.y, 0, at.y - cell.y - 1));

/**
 * 指で押したことにするマス。TOUCH.reach マス以内の、見つけてある歩けるマスのうちいちばん近いもの。
 * 押したマスが歩ける・近くに見えている敵がいる・いちばん近いのが主人公のマス・近くにないときは、押したマスのまま。
 * まだ見つけていないマスを押したときは、そこが床でも壁でも同じに扱う（結果から地形が分からないように）。
 * @param {import("../core/reduce.js").GameState} state
 * @param {Point} cell 押したマス
 * @param {Point} at 押した位置（マス単位の小数。マス (3, 2) の真ん中なら 3.5, 2.5）
 * @returns {Point}
 */
export function touchCell(state, cell, at) {
  const { map, player } = state;
  const open = (/** @type {Point} */ p) => inBounds(p, map.width, map.height) && state.seen[toIndex(p, map.width)] === 1 && isWalkable(map, p);
  if (open(cell)) return cell;
  const near = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: cell.x + dx, y: cell.y + dy }))).filter((p) => gap(at, p) <= TOUCH.reach);
  if (near.some((p) => visibleMonsterAt(state, p))) return cell;
  const [best] = near.filter(open).sort((a, b) => gap(at, a) - gap(at, b));
  return !best || (best.x === player.x && best.y === player.y) ? cell : best;
}
