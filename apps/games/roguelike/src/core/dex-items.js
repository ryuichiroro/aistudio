// 図鑑の武器・防具・装飾・アイテム（GD 69 章）: 手に入れたことのある id の記録と、分類・達成率。純粋。
import { ITEMS } from "../data/items.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./dex.js").Dex} Dex */
/** @typedef {import("../data/items.js").ItemKind} ItemKind */
/** @typedef {"weapon" | "armor" | "accessory" | "item"} ItemGroup 図鑑の分類（item は装備品でないもの） */

/**
 * 主人公の持ち物と、主人公・仲間が着けている装備の id。
 * @param {GameState} state
 * @returns {string[]}
 */
function heldItems(state) {
  const worn = [state.player, ...state.allies].flatMap((u) => Object.values(u.equipment));
  return [...state.inventory, ...worn.filter((id) => id !== null)];
}

/**
 * 1 手の前後で持っていたものを「手に入れた」に足した図鑑（増えなければ dex をそのまま返す）。前も見るのは、冒険の最初の持ち物をすぐ使っても残すため。
 * @param {Dex} dex
 * @param {GameState} prev
 * @param {GameState} next
 * @returns {Dex}
 */
export function markItems(dex, prev, next) {
  const known = dex.items ?? [];
  const found = [...new Set([...heldItems(prev), ...heldItems(next)])].filter((id) => !known.includes(id));
  return found.length > 0 ? { ...dex, items: [...known, ...found] } : dex;
}

/**
 * アイテムを手に入れたことがあるか。
 * @param {Dex} dex
 * @param {string} id
 * @returns {boolean}
 */
export function hasItem(dex, id) {
  return dex.items?.includes(id) ?? false;
}

/**
 * 分類に入るアイテム（データの並び順）。
 * @param {ItemGroup} group
 * @returns {Readonly<ItemKind>[]}
 */
export function itemsIn(group) {
  return ITEMS.filter((i) => (i.slot ?? "item") === group);
}

/**
 * 分類ごとの達成率: 手に入れた数 / 全部の数。
 * @param {Dex} dex
 * @param {ItemGroup} group
 * @returns {{ seen: number, total: number }}
 */
export function itemProgress(dex, group) {
  const list = itemsIn(group);
  return { seen: list.filter((i) => hasItem(dex, i.id)).length, total: list.length };
}
