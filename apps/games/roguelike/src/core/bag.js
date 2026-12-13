// 持ち物の枠と個数（GD 109 章）: 使うとなくなるアイテムは 1 枠に STACK_MAX 個まで重なる。装備品は 1 枠に 1 つ。
// inventory は枠ごとのアイテム id、counts は同じ並びの個数（ない・足りない所は 1）。枠を消す・差し替えるときは、必ずここを通す。
import { INVENTORY_MAX, STACK_MAX } from "../data/rules.js";
import { itemById } from "../data/items.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {Pick<GameState, "inventory" | "counts">} Bag */

/**
 * 重ねて持てるか（装備品以外）。
 * @param {string} kind
 * @returns {boolean}
 */
export function stacks(kind) {
  return itemById(kind).effect !== "equip";
}

/**
 * index 番目の枠の個数。
 * @param {Bag} state
 * @param {number} index
 * @returns {number}
 */
export function countAt(state, index) {
  return state.counts?.[index] ?? 1;
}

/**
 * 持っている個数の合計。kind を渡せばその種類だけ。
 * @param {Bag} state
 * @param {string} [kind]
 * @returns {number}
 */
export function bagTotal(state, kind) {
  return state.inventory.reduce((sum, k, i) => sum + (kind === undefined || k === kind ? countAt(state, i) : 0), 0);
}

/**
 * kind をもう 1 つ持てるか（空いた枠があるか、同じアイテムの枠に余裕がある）。
 * @param {Bag} state
 * @param {string} kind
 * @returns {boolean}
 */
export function canAdd(state, kind) {
  return state.inventory.length < INVENTORY_MAX || roomFor(state, kind) >= 0;
}

/**
 * kind を 1 つ加える（同じアイテムの余裕のある枠が先、なければ最後に新しい枠）。canAdd のときだけ呼ぶ。draft を書き換える。
 * @param {Bag} draft
 * @param {string} kind
 */
export function addItem(draft, kind) {
  const at = roomFor(draft, kind);
  if (at >= 0) setSlot(draft, at, kind, countAt(draft, at) + 1);
  else setSlot(draft, draft.inventory.length, kind, 1);
}

/**
 * index 番目の枠を kind と count 個にする（index が枠の数なら新しい枠）。draft を書き換える。
 * @param {Bag} draft
 * @param {number} index
 * @param {string} kind
 * @param {number} [count]
 */
export function setSlot(draft, index, kind, count = 1) {
  draft.counts = draft.inventory.map((_, i) => countAt(draft, i));
  draft.inventory[index] = kind;
  draft.counts[index] = count;
}

/**
 * index 番目の枠から 1 つ取り出す（なくなれば枠が消える）。draft を書き換える。
 * @param {Bag} draft
 * @param {number} index
 * @returns {string} 取り出したアイテムの id
 */
export function takeOne(draft, index) {
  const kind = draft.inventory[index];
  const left = countAt(draft, index) - 1;
  if (left > 0) { setSlot(draft, index, kind, left); return kind; }
  draft.counts = draft.inventory.map((_, i) => countAt(draft, i)).filter((_, i) => i !== index);
  draft.inventory.splice(index, 1);
  return kind;
}

/**
 * 別々の枠にある同じアイテムを、重ねられるだけ前の枠へまとめた state（まとめるものがなければ同じ state）。重ねられなかったころの続きから始めるときに使う。
 * @param {GameState} state
 * @returns {GameState}
 */
export function tidyBag(state) {
  /** @type {Bag} */
  const bag = { inventory: [], counts: [] };
  state.inventory.forEach((kind, i) => { for (let n = countAt(state, i); n > 0; n--) addItem(bag, kind); });
  return bag.inventory.length === state.inventory.length ? state : { ...state, ...bag };
}

/** @param {Bag} state @param {string} kind @returns {number} kind を重ねられる枠。なければ −1 */
function roomFor(state, kind) {
  return stacks(kind) ? state.inventory.findIndex((k, i) => k === kind && countAt(state, i) < STACK_MAX) : -1;
}
