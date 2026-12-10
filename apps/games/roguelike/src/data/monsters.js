// モンスターの種族（GD 6.1）。種族を増やすときはここに 1 件足す。

/** @typedef {"hp" | "atk" | "def" | "spd"} StatKey */
/** @typedef {Readonly<Record<StatKey, number>>} StatBlock */

/**
 * @typedef {object} Species
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {string} glyph 盤面の文字
 * @property {string} color 通常色
 * @property {string} shinyColor 色違いの色
 * @property {StatBlock} base 基礎値
 * @property {StatBlock} growth 成長率
 * @property {number} recruitRate 仲間率（0〜1、P4 で使う）
 * @property {number} exp 経験値（P3 で使う）
 * @property {Readonly<{ min: number, max: number }>} floors 出現階（両端を含む）
 */

/** @type {readonly Readonly<Species>[]} */
export const SPECIES = Object.freeze([
  Object.freeze({
    id: "mokori", name: "モコリ", glyph: "m", color: "#d9b38c", shinyColor: "#ff8fd8",
    base: Object.freeze({ hp: 12, atk: 4, def: 3, spd: 5 }),
    growth: Object.freeze({ hp: 3.0, atk: 1.0, def: 1.0, spd: 0.5 }),
    recruitRate: 0.30, exp: 2, floors: Object.freeze({ min: 1, max: 3 }),
  }),
  Object.freeze({
    id: "tsunousa", name: "ツノウサ", glyph: "u", color: "#e8e8e8", shinyColor: "#7fe0ff",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.6 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 4 }),
  }),
  Object.freeze({
    id: "karatoge", name: "カラトゲ", glyph: "k", color: "#7fb069", shinyColor: "#f2c14e",
    base: Object.freeze({ hp: 15, atk: 4, def: 7, spd: 3 }),
    growth: Object.freeze({ hp: 3.4, atk: 0.9, def: 1.5, spd: 0.3 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 5 }),
  }),
  Object.freeze({
    id: "hibachi", name: "ヒバチ", glyph: "h", color: "#ff7b4a", shinyColor: "#b48cff",
    base: Object.freeze({ hp: 8, atk: 5, def: 2, spd: 8 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.1, def: 0.6, spd: 0.8 }),
    recruitRate: 0.12, exp: 4, floors: Object.freeze({ min: 3, max: 5 }),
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
