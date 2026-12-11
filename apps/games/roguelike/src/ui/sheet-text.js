// ステータス画面と比較画面の中身（GD 11 章）。自分と仲間で同じ形 { title, lines } を作る。DOM を使わない。
import { TEXT, IV_STARS } from "../data/view.js";
import { EQUIP_SLOTS, LEVEL, SATIETY, STAT_KEYS } from "../data/rules.js";
import { speciesById } from "../data/monsters.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";
import { ivTotal, rankOf } from "../core/stats.js";
import { monsterName } from "../core/monster.js";
import { allyPower, equipBonus, playerPower } from "../core/effective.js";
import { expForNext } from "../core/progress.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Ally} Ally */
/** @typedef {{ title: string, lines: string[] }} Sheet 見出しと本文の行 */

/**
 * 個体値の ★ 表示: floor(個体値 / 3) 個の ★ と残りの ☆（全部で 5 個）。
 * @param {number} iv
 * @returns {string}
 */
export function ivStars(iv) {
  const full = Math.min(IV_STARS.max, Math.floor(iv / IV_STARS.divisor));
  return IV_STARS.full.repeat(full) + IV_STARS.empty.repeat(IV_STARS.max - full);
}

/**
 * 自分のステータス: レベル・EXP（次まで）・HP・満腹度・能力値・装備・一時的な効果・冒険の記録。
 * @param {GameState} state
 * @returns {Sheet}
 */
export function playerSheet(state) {
  const p = state.player;
  const stats = playerPower(state);
  /** @type {string[]} */
  const effects = [...(state.boost ? [TEXT.effectBoost(state.boost.turns)] : []), ...statusTexts(p)];
  return {
    title: TEXT.sheetPlayerTitle,
    lines: [
      levelLine(p),
      `${TEXT.sheetHp(p.hp, stats.hp)}　${TEXT.sheetSatiety(p.satiety, SATIETY.max)}`,
      TEXT.sheetStats(stats, equipBonus(p.equipment)),
      ...equipmentLines(p.equipment),
      ...skillLines(p),
      TEXT.sheetEffects(effects),
      TEXT.sheetRecord(state),
    ],
  };
}

/**
 * 仲間のステータス: 種族・ランク・色違いか・レベル・EXP・HP・能力値・個体値（★ と数値）・装備。見出しは名前。
 * @param {Ally} ally
 * @returns {Sheet}
 */
export function allySheet(ally) {
  const stats = allyPower(ally);
  return {
    title: monsterName(ally),
    lines: [
      speciesLine(ally),
      levelLine(ally),
      TEXT.sheetHp(ally.hp, stats.hp),
      TEXT.sheetStats(stats, equipBonus(ally.equipment)),
      ...ivLines(ally),
      ...equipmentLines(ally.equipment),
      ...skillLines(ally),
      TEXT.sheetUseSkills(ally.useSkills),
      TEXT.sheetEffects(statusTexts(ally)),
    ],
  };
}

/**
 * スキルの一覧（名前・残りのクールタイム・説明）。
 * @param {{ skills: import("../core/skills.js").SkillSlot[] }} unit
 * @returns {string[]}
 */
export function skillLines(unit) {
  const rows = unit.skills.map((s) => { const k = skillById(s.id); return TEXT.sheetSkill(k.name, k.desc, s.cd); });
  return [TEXT.sheetSkillsTitle, ...(rows.length > 0 ? rows : [TEXT.sheetNoSkills])];
}

/**
 * 能力アップと状態異常の表示。
 * @param {{ ail: import("../core/skills.js").Ailments, buff: import("../core/skills.js").Buff | null }} unit
 * @returns {string[]}
 */
export function statusTexts(unit) {
  const ails = /** @type {(keyof typeof TEXT.ailNames)[]} */ (["sleep", "poison", "bind"]).filter((k) => unit.ail[k] > 0).map((k) => TEXT.effectAil(TEXT.ailNames[k], unit.ail[k]));
  return [...(unit.buff ? [TEXT.effectBuff(unit.buff.atk, unit.buff.def, unit.buff.turns)] : []), ...ails];
}

/**
 * 入れ替えの比較用の短いステータス: 種族・ランク・色違いか・Lv・個体値。
 * @param {Ally} ally
 * @returns {Sheet}
 */
export function compareSheet(ally) {
  return { title: monsterName(ally), lines: [speciesLine(ally), `Lv ${ally.level}`, ...ivLines(ally)] };
}

/**
 * @param {Ally} ally
 * @returns {string}
 */
function speciesLine(ally) {
  return TEXT.sheetSpecies(speciesById(ally.species).name, rankOf(ally.ivs), ally.shiny);
}

/**
 * @param {{ level: number, exp: number }} unit
 * @returns {string}
 */
function levelLine(unit) {
  const toNext = unit.level < LEVEL.maxLevel ? expForNext(unit.level) - unit.exp : null;
  return TEXT.sheetLevel(unit.level, unit.exp, toNext);
}

/**
 * @param {Ally} ally
 * @returns {string[]}
 */
function ivLines(ally) {
  return [TEXT.sheetIvTitle(ivTotal(ally.ivs)), ...STAT_KEYS.map((k) => TEXT.sheetIv(TEXT.ivLabels[k], ivStars(ally.ivs[k]), ally.ivs[k]))];
}

/**
 * @param {import("../core/equipment.js").Equipment} equipment
 * @returns {string[]}
 */
function equipmentLines(equipment) {
  return [
    TEXT.sheetEquipTitle,
    ...EQUIP_SLOTS.map((slot) => {
      const kind = equipment[slot];
      if (!kind) return TEXT.sheetEquip(TEXT.equipSlots[slot], TEXT.equipNone, "");
      const item = itemById(kind);
      return TEXT.sheetEquip(TEXT.equipSlots[slot], item.name, item.bonus ? TEXT.bonusText(item.bonus) : "");
    }),
  ];
}
