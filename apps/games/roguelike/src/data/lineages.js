// 種族の系統（GD 30 章）。全部の種族が 1 つ持つ（Species.lineage）。あとで作る「合成」で、系統の組み合わせから生まれる種族を決めるのに使う。

/** @typedef {Readonly<{ id: string, name: string }>} Lineage */

/** 系統の一覧（並びは開発用ページ・図鑑の順） @type {readonly Lineage[]} */
export const LINEAGES = Object.freeze([
  Object.freeze({ id: "beast", name: "獣" }),
  Object.freeze({ id: "insect", name: "虫" }),
  Object.freeze({ id: "bird", name: "鳥" }),
  Object.freeze({ id: "stone", name: "石" }),
  Object.freeze({ id: "plant", name: "植物" }),
  Object.freeze({ id: "water", name: "水" }),
  Object.freeze({ id: "spirit", name: "霊" }),
  Object.freeze({ id: "machine", name: "機械" }),
  Object.freeze({ id: "demon", name: "悪魔" }),
]);

/**
 * id から系統を引く。
 * @param {string} id
 * @returns {Lineage}
 */
export function lineageById(id) {
  const found = LINEAGES.find((l) => l.id === id);
  if (!found) throw new Error(`lineageById: 不明な系統 ${id}`);
  return found;
}
