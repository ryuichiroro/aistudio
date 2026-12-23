// 足元のアイテムの交換（GD 26.3）: 手放すもの（持ち物か、主人公が装備しているもの）を足元に置き、足元のアイテムを持ち物に入れる。手放したものには、乗っただけでは拾わない印（own。GD 229 章）を付ける。draft を書き換える。
import { INVENTORY_MAX } from "../data/rules.js";
import { itemById, withCount } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { countAt, setSlot } from "./bag.js";
import { pushLog } from "./log.js";
import { itemAt, pickUp } from "./items.js";
import { clampHp, equip, wearerName, wearerOf } from "./equipment.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./equipment.js").EquipSlot} EquipSlot */
/** @typedef {import("./equipment.js").Wearer} Wearer */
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
  const { kind: take, n: taken = 1 } = draft.items[at];
  let given;
  let count = 1; // 重なっている枠は、枠ごと手放す（GD 109 章）
  if ("index" in give) {
    given = draft.inventory[give.index];
    count = countAt(draft, give.index);
    setSlot(draft, give.index, take, taken);
  } else {
    given = /** @type {string} */ (p.equipment[give.slot]);
    if (draft.inventory.length < INVENTORY_MAX) { p.equipment[give.slot] = null; setSlot(draft, draft.inventory.length, take, taken); }
    else p.equipment[give.slot] = take;
    clampHp(draft, "player");
  }
  draft.items[at] = { kind: given, x: p.x, y: p.y, ...(count > 1 ? { n: count } : {}), own: true };
  pushLog(draft, MESSAGES.swapped(withCount(itemById(given).name, count), withCount(itemById(take).name, taken)));
}

/**
 * 足元のアイテムを who がその場で装備できるか（足元が装備品なら、持ち物がいっぱいでもできる）。
 * @param {GameState} state
 * @param {Wearer} [who] 主人公か仲間の id
 * @returns {boolean}
 */
export function canWear(state, who = "player") {
  const foot = itemAt(state, state.player);
  return foot !== null && itemById(foot).effect === "equip" && wearerOf(state, who) !== null;
}

/**
 * 足元の装備品を who が装備する（canWear のときだけ呼ぶ）。外した品は持ち物に入れ、いっぱいなら足元に置く。
 * @param {GameState} draft
 * @param {Wearer} [who]
 */
export function wearItem(draft, who = "player") {
  const p = draft.player;
  if (draft.inventory.length < INVENTORY_MAX) {
    pickUp(draft);
    equip(draft, draft.inventory.length - 1, who);
    return;
  }
  const at = draft.items.findIndex((it) => it.x === p.x && it.y === p.y);
  const item = itemById(draft.items[at].kind);
  const slot = /** @type {EquipSlot} */ (item.slot);
  const { equipment } = /** @type {{ equipment: import("./equipment.js").Equipment }} */ (wearerOf(draft, who));
  const old = equipment[slot];
  equipment[slot] = item.id;
  if (old) { // いっぱいなので、外した品が足元に残る
    draft.items[at] = { kind: old, x: p.x, y: p.y, own: true };
    pushLog(draft, MESSAGES.swapped(itemById(old).name, item.name));
  } else draft.items.splice(at, 1);
  clampHp(draft, who);
  pushLog(draft, MESSAGES.equipped(wearerName(draft, who), item.name));
}

/** 足元のアイテムを、持ち物の番号の代わりに指す番号（use の index。GD 156 章） */
export const FOOT_INDEX = -1;

/**
 * 持ち物の index 番目（FOOT_INDEX なら足元）のアイテムの id。なければ undefined。
 * @param {GameState} state
 * @param {number} index
 * @returns {string | undefined}
 */
export function bagItemAt(state, index) {
  return index === FOOT_INDEX ? itemAt(state, state.player) ?? undefined : state.inventory[index];
}

/**
 * 足元のアイテムを 1 つ、持ち物の最後の新しい枠へ移した state（その場で使うため。いっぱいでも移す）。足元に使えるアイテムがなければ null。
 * 入力の state は変えない。使う処理（useItem）がその枠から 1 つ取り出すので、使い終わると枠は消える。
 * @param {GameState} state
 * @returns {{ state: GameState, index: number } | null}
 */
export function footInBag(state) {
  const p = state.player;
  const at = state.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (at < 0 || itemById(state.items[at].kind).effect === "equip") return null;
  const lying = state.items[at];
  const items = state.items.slice();
  if ((lying.n ?? 1) > 1) items[at] = { ...lying, n: (lying.n ?? 1) - 1 };
  else items.splice(at, 1);
  const bag = { inventory: state.inventory.slice(), counts: state.inventory.map((_, i) => countAt(state, i)) };
  setSlot(bag, bag.inventory.length, lying.kind, 1);
  return { state: { ...state, items, ...bag }, index: bag.inventory.length - 1 };
}
