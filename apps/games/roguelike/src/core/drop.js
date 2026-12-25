// 持ち物を置く（GD 229 章）: 足元に置けない分は、近くのマスへずらす。階を作るときの置き方は item-place.js。
import { itemById, withCount } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { DROP_REACH, STACK_MAX } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { countAt, stacks, takeOne } from "./bag.js";
import { pushLog } from "./log.js";
import { tileAt } from "./map.js";
import { cellsByWalk } from "./nearby.js";
import { isOccupied } from "./units.js";
import { heroSight } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ x: number, y: number, n: number }} DropSpot 置くマスと、そこに置く個数 */

/** p にあと何個置けるか（別のアイテムがあれば 0） @param {GameState} state @param {Point} p @param {string} kind @returns {number} */
function roomAtCell(state, p, kind) {
  const lying = state.items.find((it) => it.x === p.x && it.y === p.y);
  if (!lying) return stacks(kind) ? STACK_MAX : 1;
  return lying.kind === kind && stacks(kind) ? Math.max(0, STACK_MAX - (lying.n ?? 1)) : 0;
}

/** アイテムを重ねない置物のあるマスか @param {GameState} state @param {Point} p @returns {boolean} */
export function hasFixture(state, p) {
  return [state.graves, state.chests, state.waypoints, state.shrines, state.candles].some((list) => list?.some((o) => o.x === p.x && o.y === p.y));
}

/**
 * 持ち物の index 番目を count 個置くマス。足元が先で、入らない分は歩いて近い順に DROP_REACH マスまで。乱数は使わない。
 * @param {GameState} state
 * @param {number} index
 * @param {number} [count]
 * @returns {DropSpot[] | null} 全部を置けないとき・個数がおかしいときは null
 */
export function dropSpots(state, index, count = 1) {
  const kind = state.inventory[index];
  if (kind === undefined || !Number.isInteger(count) || count < 1 || count > countAt(state, index)) return null;
  /** @type {DropSpot[]} */
  const spots = [];
  let left = count;
  const put = (/** @type {Point} */ p) => {
    const n = Math.min(left, roomAtCell(state, p, kind));
    if (n > 0) spots.push({ x: p.x, y: p.y, n });
    left -= n;
  };
  if (tileAt(state.map, state.player) !== TILE.stairs) put(state.player);
  if (left === 0) return spots;
  const sees = heroSight(state);
  for (const p of cellsByWalk(state.map, state.player, DROP_REACH)) {
    if (tileAt(state.map, p) !== TILE.floor || !sees(p) || isOccupied(state, p) || hasFixture(state, p)) continue;
    put(p);
    if (left === 0) return spots;
  }
  return null;
}

/**
 * 持ち物の index 番目を count 個、足元か近くに全部置けるか。
 * @param {GameState} state
 * @param {number} index
 * @param {number} [count]
 * @returns {boolean}
 */
export function canDrop(state, index, count = 1) {
  return dropSpots(state, index, count) !== null;
}

/**
 * 持ち物の index 番目を count 個置く（canDrop のときだけ呼ぶ）。置いた山には、乗っただけでは拾わない印（own）が付く。draft を書き換える。
 * @param {GameState} draft
 * @param {number} index
 * @param {number} [count]
 */
export function dropItem(draft, index, count = 1) {
  const spots = dropSpots(draft, index, count);
  if (!spots) return;
  const kind = draft.inventory[index];
  for (let i = 0; i < count; i++) takeOne(draft, index);
  let under = 0;
  for (const { x, y, n } of spots) {
    if (x === draft.player.x && y === draft.player.y) under = n;
    const pile = draft.items.find((it) => it.x === x && it.y === y);
    if (pile) Object.assign(pile, { n: (pile.n ?? 1) + n, own: true });
    else draft.items.push({ kind, x, y, ...(n > 1 ? { n } : {}), own: true });
  }
  const { name } = itemById(kind);
  if (under > 0) pushLog(draft, MESSAGES.dropItem(withCount(name, under)));
  if (under < count) pushLog(draft, MESSAGES.dropNear(withCount(name, count - under)));
}
