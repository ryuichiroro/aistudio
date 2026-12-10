// モンスターの種族（GD 6.1）。種族を増やすときはここに 1 件足し、絵を data/sprites に足す。

/** @typedef {"hp" | "atk" | "def" | "spd"} StatKey */
/** @typedef {Readonly<Record<StatKey, number>>} StatBlock */

/**
 * @typedef {object} Species
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {StatBlock} base 基礎値
 * @property {StatBlock} growth 成長率
 * @property {number} recruitRate 仲間率（0〜1、P4 で使う）
 * @property {number} exp 経験値（P3 で使う）
 * @property {Readonly<{ min: number, max: number }>} floors 出現階（両端を含む。ボスは BOSS の設定で出す）
 * @property {boolean} [boss] ボスなら true（通常の出現・仲間・色違いの対象外）
 */

/** @type {readonly Readonly<Species>[]} */
export const SPECIES = Object.freeze([
  Object.freeze({
    id: "mokori", name: "モコリ",
    base: Object.freeze({ hp: 12, atk: 4, def: 3, spd: 5 }),
    growth: Object.freeze({ hp: 3.0, atk: 1.0, def: 1.0, spd: 0.5 }),
    recruitRate: 0.30, exp: 2, floors: Object.freeze({ min: 1, max: 3 }),
  }),
  Object.freeze({
    id: "tsunousa", name: "ツノウサ",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.6 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 4 }),
  }),
  Object.freeze({
    id: "karatoge", name: "カラトゲ",
    base: Object.freeze({ hp: 15, atk: 4, def: 7, spd: 3 }),
    growth: Object.freeze({ hp: 3.4, atk: 0.9, def: 1.5, spd: 0.3 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 5 }),
  }),
  Object.freeze({
    id: "hibachi", name: "ヒバチ",
    base: Object.freeze({ hp: 8, atk: 5, def: 2, spd: 8 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.1, def: 0.6, spd: 0.8 }),
    recruitRate: 0.12, exp: 4, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "tsuchikure", name: "ツチクレ",
    base: Object.freeze({ hp: 18, atk: 6, def: 6, spd: 3 }),
    growth: Object.freeze({ hp: 3.6, atk: 1.2, def: 1.2, spd: 0.3 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "kazekiri", name: "カゼキリ",
    base: Object.freeze({ hp: 10, atk: 7, def: 3, spd: 9 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.5, def: 0.7, spd: 0.9 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 4, max: 5 }),
  }),
  Object.freeze({
    id: "ooguro", name: "オオグロガネ",
    base: Object.freeze({ hp: 90, atk: 13, def: 9, spd: 6 }),
    growth: Object.freeze({ hp: 0, atk: 0, def: 0, spd: 0 }),
    recruitRate: 0, exp: 60, floors: Object.freeze({ min: 5, max: 5 }), boss: true,
  }),
]);

/**
 * id から種族を引く。
 * @param {string} id
 * @returns {Readonly<Species>}
 */
export function speciesById(id) {
  const found = SPECIES.find((s) => s.id === id);
  if (!found) throw new Error(`speciesById: 不明な種族 ${id}`);
  return found;
}
