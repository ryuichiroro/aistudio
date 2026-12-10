// アイテム（GD 9 章）。増やすときはここに 1 件足し、絵を data/sprites に足す。効果の種類ごとの処理は core/items.js。

/**
 * @typedef {object} ItemKind
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {"heal" | "food" | "recruit" | "reveal"} effect 効果の種類
 * @property {number} amount 効果の量（heal: HP、food: 満腹度、recruit: 仲間率の加算、reveal: 使わない）
 * @property {number} weight 出現の重み
 */

/** @type {readonly Readonly<ItemKind>[]} */
export const ITEMS = Object.freeze([
  Object.freeze({ id: "herb", name: "癒し草", effect: "heal", amount: 30, weight: 35 }),
  Object.freeze({ id: "bread", name: "保存パン", effect: "food", amount: 50, weight: 30 }),
  Object.freeze({ id: "flute", name: "招き笛", effect: "recruit", amount: 0.25, weight: 15 }),
  Object.freeze({ id: "chart", name: "見通しの紙", effect: "reveal", amount: 0, weight: 20 }),
]);

/**
 * id からアイテムを引く。
 * @param {string} id
 * @returns {Readonly<ItemKind>}
 */
export function itemById(id) {
  const found = ITEMS.find((i) => i.id === id);
  if (!found) throw new Error(`itemById: 不明なアイテム ${id}`);
  return found;
}
