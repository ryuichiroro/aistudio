// 足元のアイテムの交換（GD 26.3）: 手放すもの（持ち物か、主人公が装備しているもの）を足元に置き、足元のアイテムを持ち物に入れる。draft を書き換える。
import { INVENTORY_MAX } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { pushLog } from "./log.js";
import { itemAt } from "./items.js";
import { clampHp } from "./equipment.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./equipment.js").EquipSlot} EquipSlot */
/** @typedef {{ index: number } | { slot: EquipSlot }} SwapGive 手放すもの: 持ち物の index 番目か、主人公の slot の装備 */

/**
 * 交換できるか: 足元にアイテムがあり、手放すものがある。装備を手放すときは、足元のアイテムが持ち物に入るか（空きがある）、同じ枠の装備品であること。
 * @param {GameState} state
 * @param {SwapGive} give
 * @returns {boolean}
 */
export function canSwap(state, give) {
  const foot = itemAt(state, state.player);
  if (!foot || !give || typeof give !== "object") return false;
  if ("index" in give) return Number.isInteger(give.index) && state.inventory[give.index] !== undefined;
  const worn = state.player.equipment[give.slot];
  if (!worn) return false;
  return state.inventory.length < INVENTORY_MAX || itemById(foot).slot === give.slot;
}

/**
 * 交換する（canSwap のときだけ呼ぶ）。持ち物の品は同じ位置に足元のアイテムが入る。
 * 装備は外して足元に置き、足元のアイテムは持ち物の最後に入れる（いっぱいなら同じ枠に装備する）。
 * @param {GameState} draft
 * @param {SwapGive} give
 */
export function swapItem(draft, give) {
  const p = draft.player;
  const at = draft.items.findIndex((it) => it.x === p.x && it.y === p.y);
  const take = draft.items[at].kind;
  let given;
  if ("index" in give) {
    given = draft.inventory[give.index];
    draft.inventory[give.index] = take;
  } else {
    given = /** @type {string} */ (p.equipment[give.slot]);
    if (draft.inventory.length < INVENTORY_MAX) { p.equipment[give.slot] = null; draft.inventory.push(take); }
    else p.equipment[give.slot] = take;
    clampHp(draft, "player");
  }
  draft.items[at] = { kind: given, x: p.x, y: p.y };
  pushLog(draft, MESSAGES.swapped(itemById(given).name, itemById(take).name));
}
