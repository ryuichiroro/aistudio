// モンスターの種族（GD 6.1・28・30 章）。雑魚を増やすときは data/newcomers.js に 1 件足し、絵を data/sprites に足す。中ボス・大ボスは data/boss-species.js。
import { BOSS_ALLY_SPECIES } from "./boss-allies.js";
import { BOSS_SPECIES } from "./boss-species.js";
import { BOSS_UNLOCK_SPECIES } from "./boss-unlock.js";
import { LORD_SPECIES } from "./lords.js";
import { MORE_SPECIES } from "./monsters2.js";
import { NEWCOMER_SPECIES } from "./newcomers.js";
import { NEWCOMER2_SPECIES } from "./newcomers2.js";
import { NEWCOMER3_SPECIES } from "./newcomers3.js";
import { NEWCOMER4_SPECIES } from "./newcomers4.js";
import { SUPPORT_SPECIES } from "./supporters.js";
import { ENCHANTER_SPECIES, NEW_SPECIES, TALENTED_SPECIES } from "./monsters3.js";

/** @typedef {"hp" | "atk" | "def" | "spd" | "luk"} StatKey */
/** @typedef {Readonly<Record<StatKey, number>>} StatBlock */
/** @typedef {"sleeper" | "shooter" | "coward" | "pack"} Trait sleeper 最初は眠っている / shooter 離れて撃ち、狙える間は寄らない / coward HP が減ると逃げる / pack 群れで出る */

/**
 * @typedef {object} Species
 * @property {string} id state に入る識別子
 * @property {string} name 表示名
 * @property {string} lineage 系統の id（data/lineages.js。GD 30 章）
 * @property {StatBlock} base 基礎値
 * @property {StatBlock} growth 成長率
 * @property {number} recruitRate 仲間率（0〜1、P4 で使う）
 * @property {number} exp 経験値（P3 で使う）
 * @property {Readonly<{ min: number, max: number }>} floors 出現階（両端を含む。ボスは BOSS の設定で出す）
 * @property {number} [finalHpRate] 四捨五入後の最大 HP に掛ける倍率
 * @property {number} [bossUnlock] 出現解放に必要な大ボスの撃破種類数（実績で解放する）
 * @property {boolean} [boss] ボスなら true（通常の出現・仲間・色違いの対象外）
 * @property {readonly string[]} [themes] 出やすい景色の id（あればその景色にだけ出て、重みは SPAWN.nativeWeight。なければどの景色にも重み 1。GD 28 章）
 * @property {Trait} [trait] 行動の特徴（数値は data/rules.js の BEHAVIOR。GD 28 章）
 * @property {import("./talents.js").TalentId} [talent] 特性（いつも働く力。GD 86 章）
 * @property {import("./newcomers2.js").FoeStyle} [style] 固有の戦い方（予告の突進・かばうなど。GD 164 章）
 * @property {boolean} [unique] 専用の中ボスなら true（通常の出現の対象外。中ボスとしてだけ出る。GD 24 章。戦い方は data/midbosses.js）
 * @property {boolean} [lord] ぬし専用モンスターなら true（unique も true。GD 91 章。戦い方は data/lords.js）
 */

/** 全部の種族（雑魚 → 専用の中ボス → 大ボス → ぬし専用モンスター） @type {readonly Readonly<Species>[]} */
export const SPECIES = Object.freeze([
  Object.freeze({
    id: "mokori", name: "モコリ", lineage: "beast",
    base: Object.freeze({ hp: 12, atk: 4, def: 3, spd: 5, luk: 4 }),
    growth: Object.freeze({ hp: 3.0, atk: 1.0, def: 1.0, spd: 0.5, luk: 0.4 }),
    recruitRate: 0.30, exp: 2, floors: Object.freeze({ min: 1, max: 3 }),
  }),
  Object.freeze({
    id: "tsunousa", name: "ツノウサ", lineage: "beast",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6, luk: 5 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.6, luk: 0.5 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 4 }),
  }),
  Object.freeze({
    id: "karatoge", name: "カラトゲ", lineage: "insect",
    base: Object.freeze({ hp: 15, atk: 4, def: 7, spd: 3, luk: 3 }),
    growth: Object.freeze({ hp: 3.4, atk: 0.9, def: 1.5, spd: 0.3, luk: 0.4 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 5 }),
  }),
  Object.freeze({
    id: "hibachi", name: "ヒバチ", lineage: "insect",
    base: Object.freeze({ hp: 8, atk: 5, def: 2, spd: 8, luk: 4 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.1, def: 0.6, spd: 0.8, luk: 0.5 }),
    recruitRate: 0.12, exp: 4, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "tsuchikure", name: "ツチクレ", lineage: "stone",
    base: Object.freeze({ hp: 18, atk: 6, def: 6, spd: 3, luk: 1 }),
    growth: Object.freeze({ hp: 3.6, atk: 1.2, def: 1.2, spd: 0.3, luk: 0.2 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 3, max: 5 }),
  }),
  Object.freeze({
    id: "kazekiri", name: "カゼキリ", lineage: "bird",
    base: Object.freeze({ hp: 10, atk: 7, def: 3, spd: 9, luk: 5 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.5, def: 0.7, spd: 0.9, luk: 0.6 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 4, max: 5 }),
  }),
  Object.freeze({
    id: "nemuritake", name: "ネムリタケ", lineage: "plant",
    base: Object.freeze({ hp: 13, atk: 4, def: 3, spd: 3, luk: 2 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 0.9, spd: 0.3, luk: 0.3 }),
    recruitRate: 0.25, exp: 3, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["mossCave", "rootHollow", "mushroomGrotto"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "potari", name: "ポタリ", lineage: "water",
    base: Object.freeze({ hp: 6, atk: 3, def: 2, spd: 6, luk: 3 }),
    growth: Object.freeze({ hp: 1.8, atk: 0.8, def: 0.5, spd: 0.6, luk: 0.4 }),
    recruitRate: 0.30, exp: 2, floors: Object.freeze({ min: 1, max: 3 }),
    themes: Object.freeze(["sunkenRuins"]), trait: "pack",
  }),
  Object.freeze({
    id: "kaimoguri", name: "カイモグリ", lineage: "water",
    base: Object.freeze({ hp: 14, atk: 4, def: 7, spd: 2, luk: 3 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 1.5, spd: 0.2, luk: 0.4 }),
    recruitRate: 0.18, exp: 3, floors: Object.freeze({ min: 1, max: 3 }),
    themes: Object.freeze(["sunkenRuins", "sandTemple"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "kirabane", name: "キラバネ", lineage: "insect",
    base: Object.freeze({ hp: 9, atk: 6, def: 2, spd: 6, luk: 6 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.3, def: 0.5, spd: 0.6, luk: 0.6 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 4 }),
    themes: Object.freeze(["crystalMine", "mushroomGrotto"]), trait: "shooter",
  }),
  Object.freeze({
    id: "yakeiwa", name: "ヤケイワ", lineage: "stone",
    base: Object.freeze({ hp: 20, atk: 6, def: 9, spd: 2, luk: 1 }),
    growth: Object.freeze({ hp: 3.6, atk: 1.1, def: 1.6, spd: 0.2, luk: 0.2 }),
    recruitRate: 0.10, exp: 6, floors: Object.freeze({ min: 3, max: 5 }),
    themes: Object.freeze(["emberRift", "sandTemple"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "hitodamari", name: "ヒトダマリ", lineage: "spirit",
    base: Object.freeze({ hp: 11, atk: 7, def: 3, spd: 8, luk: 5 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.4, def: 0.6, spd: 0.8, luk: 0.6 }),
    recruitRate: 0.12, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["emberRift", "boneVale"]), trait: "coward",
  }),
  Object.freeze({
    id: "hyougaeru", name: "ヒョウガエル", lineage: "water",
    base: Object.freeze({ hp: 13, atk: 6, def: 4, spd: 5, luk: 3 }),
    growth: Object.freeze({ hp: 2.8, atk: 1.2, def: 0.8, spd: 0.5, luk: 0.4 }),
    recruitRate: 0.14, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["frozenHollow"]), trait: "shooter",
  }),
  Object.freeze({
    id: "shimonoke", name: "シモノケ", lineage: "beast",
    base: Object.freeze({ hp: 24, atk: 7, def: 5, spd: 3, luk: 3 }),
    growth: Object.freeze({ hp: 4.0, atk: 1.3, def: 1.0, spd: 0.3, luk: 0.4 }),
    recruitRate: 0.10, exp: 7, floors: Object.freeze({ min: 3, max: 5 }),
    themes: Object.freeze(["frozenHollow"]),
  }),
  Object.freeze({
    id: "karayoroi", name: "カラヨロイ", lineage: "spirit",
    base: Object.freeze({ hp: 22, atk: 8, def: 8, spd: 4, luk: 5 }),
    growth: Object.freeze({ hp: 3.4, atk: 1.5, def: 1.5, spd: 0.4, luk: 0.6 }),
    recruitRate: 0.08, exp: 9, floors: Object.freeze({ min: 5, max: 5 }),
    themes: Object.freeze(["oldCastle"]),
  }),
  Object.freeze({
    id: "yorubasa", name: "ヨルバサ", lineage: "bird",
    base: Object.freeze({ hp: 10, atk: 7, def: 3, spd: 10, luk: 5 }),
    growth: Object.freeze({ hp: 2.2, atk: 1.3, def: 0.5, spd: 1.0, luk: 0.6 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 5, max: 5 }),
    themes: Object.freeze(["oldCastle"]), trait: "pack",
  }),
  Object.freeze({
    id: "tsutamaki", name: "ツタマキ", lineage: "plant",
    base: Object.freeze({ hp: 14, atk: 4, def: 4, spd: 3, luk: 2 }),
    growth: Object.freeze({ hp: 3.0, atk: 0.9, def: 0.9, spd: 0.3, luk: 0.3 }),
    recruitRate: 0.22, exp: 3, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["mossCave"]),
  }),
  Object.freeze({
    id: "togemi", name: "トゲミ", lineage: "plant",
    base: Object.freeze({ hp: 12, atk: 6, def: 4, spd: 2, luk: 2 }),
    growth: Object.freeze({ hp: 2.6, atk: 1.2, def: 0.8, spd: 0.2, luk: 0.3 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 3 }),
    themes: Object.freeze(["sunkenRuins"]), trait: "shooter",
  }),
  Object.freeze({
    id: "kageboushi", name: "カゲボウシ", lineage: "spirit",
    base: Object.freeze({ hp: 8, atk: 8, def: 2, spd: 11, luk: 5 }),
    growth: Object.freeze({ hp: 1.9, atk: 1.6, def: 0.4, spd: 1.0, luk: 0.6 }),
    recruitRate: 0.10, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["crystalMine"]),
  }),
  Object.freeze({
    id: "yukifukuro", name: "ユキフクロ", lineage: "bird",
    base: Object.freeze({ hp: 11, atk: 6, def: 3, spd: 9, luk: 6 }),
    growth: Object.freeze({ hp: 2.4, atk: 1.2, def: 0.6, spd: 0.9, luk: 0.6 }),
    recruitRate: 0.12, exp: 5, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["frozenHollow"]), trait: "coward",
  }),
  Object.freeze({
    id: "nehori", name: "ネホリ", lineage: "beast",
    base: Object.freeze({ hp: 7, atk: 4, def: 2, spd: 5, luk: 3 }),
    growth: Object.freeze({ hp: 1.9, atk: 0.9, def: 0.5, spd: 0.5, luk: 0.4 }),
    recruitRate: 0.28, exp: 2, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["rootHollow"]), trait: "pack",
  }),
  Object.freeze({
    id: "neishi", name: "ネイシ", lineage: "stone",
    base: Object.freeze({ hp: 12, atk: 3, def: 8, spd: 2, luk: 1 }),
    growth: Object.freeze({ hp: 2.6, atk: 0.7, def: 1.6, spd: 0.2, luk: 0.2 }),
    recruitRate: 0.2, exp: 3, floors: Object.freeze({ min: 1, max: 2 }),
    themes: Object.freeze(["rootHollow"]),
  }),
  Object.freeze({
    id: "shidagakure", name: "シダガクレ", lineage: "plant",
    base: Object.freeze({ hp: 14, atk: 5, def: 4, spd: 4, luk: 4 }),
    growth: Object.freeze({ hp: 3, atk: 1, def: 0.8, spd: 0.4, luk: 0.5 }),
    recruitRate: 0.18, exp: 4, floors: Object.freeze({ min: 2, max: 3 }),
    themes: Object.freeze(["mushroomGrotto"]), trait: "sleeper",
  }),
  Object.freeze({
    id: "tsuyukurage", name: "ツユクラゲ", lineage: "water",
    base: Object.freeze({ hp: 12, atk: 5, def: 3, spd: 3, luk: 3 }),
    growth: Object.freeze({ hp: 2.5, atk: 1.1, def: 0.6, spd: 0.3, luk: 0.4 }),
    recruitRate: 0.15, exp: 4, floors: Object.freeze({ min: 2, max: 3 }),
    themes: Object.freeze(["mushroomGrotto"]), trait: "shooter",
  }),
  Object.freeze({
    id: "sunamori", name: "スナモリ", lineage: "stone",
    base: Object.freeze({ hp: 19, atk: 8, def: 5, spd: 1, luk: 1 }),
    growth: Object.freeze({ hp: 3.4, atk: 1.7, def: 1, spd: 0.1, luk: 0.2 }),
    recruitRate: 0.1, exp: 6, floors: Object.freeze({ min: 3, max: 4 }),
    themes: Object.freeze(["sandTemple"]),
  }),
  Object.freeze({
    id: "karehane", name: "カレハネ", lineage: "bird",
    base: Object.freeze({ hp: 7, atk: 7, def: 1, spd: 13, luk: 5 }),
    growth: Object.freeze({ hp: 1.7, atk: 1.4, def: 0.3, spd: 1.1, luk: 0.6 }),
    recruitRate: 0.1, exp: 5, floors: Object.freeze({ min: 4, max: 4 }),
    themes: Object.freeze(["boneVale"]),
  }),
  ...MORE_SPECIES,
  ...NEW_SPECIES,
  ...ENCHANTER_SPECIES,
  ...TALENTED_SPECIES,
  ...NEWCOMER_SPECIES,
  ...NEWCOMER2_SPECIES,
  ...NEWCOMER3_SPECIES,
  ...NEWCOMER4_SPECIES,
  ...BOSS_UNLOCK_SPECIES,
  ...SUPPORT_SPECIES,
  ...BOSS_SPECIES,
  ...LORD_SPECIES,
]);

/**
 * id から種族を引く（SPECIES にない、仲間になった大ボスの種族も。GD 182 章）。
 * @param {string} id
 * @returns {Readonly<Species>}
 */
export function speciesById(id) {
  const found = SPECIES.find((s) => s.id === id) ?? BOSS_ALLY_SPECIES.find((s) => s.id === id);
  if (!found) throw new Error(`speciesById: 不明な種族 ${id}`);
  return found;
}
