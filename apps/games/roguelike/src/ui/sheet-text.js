// ステータス画面の文字の中身（GD 11 章）: 自分の { title, lines } と、仲間のカードに足す行。カードの中身は ui/card-model.js。DOM を使わない。
import { heroName } from "../core/hero-name.js";
import { TEXT, IV_STARS } from "../data/view.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { EQUIP_SLOTS, LEVEL, SATIETY } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { skillById } from "../data/skills.js";
import { equipBonus, playerPower } from "../core/effective.js";
import { critChance, evadeChance, hitChance } from "../core/gear-effects.js";
import { expForNext } from "../core/progress.js";
import { countOf } from "../core/level-choice.js";
import { passiveById } from "../data/passives.js";
import { PLAY_TEXT } from "../data/play-text.js";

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
    title: heroName(state),
    lines: [
      levelLine(p),
      `${TEXT.sheetHp(p.hp, stats.hp)}　${TEXT.sheetSatiety(p.satiety, SATIETY.max)}`,
      TEXT.sheetStats(stats, equipBonus(p.equipment)),
      TEXT.sheetLuck(critChance(state, p), hitChance(state, p), evadeChance(state, p)),
      ...equipmentLines(p.equipment),
      ...skillLines(p),
      ...passiveLines(p.passives),
      TEXT.sheetEffects(effects),
      TEXT.sheetRecord(state),
    ],
  };
}

/**
 * 仲間のステータス画面で、カードの下に足す行: EXP（次まで）・スキルを使うか・一時的な効果。
 * @param {Ally} ally
 * @returns {string[]}
 */
export function allyNotes(ally) {
  return [CARD_TEXT.exp(ally.exp, expToNext(ally)), TEXT.sheetUseSkills(ally.useSkills), TEXT.sheetEffects(statusTexts(ally))];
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
 * 主人公のパッシブの一覧（名前・重ねた数・1 つ分の効果）。
 * @param {readonly string[]} [passives]
 * @returns {string[]}
 */
export function passiveLines(passives = []) {
  const rows = [...new Set(passives)].map((id) => { const p = passiveById(id); return PLAY_TEXT.passiveRow(p.name, countOf(passives, id), p.max, p.desc); });
  return [PLAY_TEXT.passiveTitle, ...(rows.length > 0 ? rows : [PLAY_TEXT.passiveNone])];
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
 * @param {{ level: number, exp: number }} unit
 * @returns {string}
 */
function levelLine(unit) {
  return TEXT.sheetLevel(unit.level, unit.exp, expToNext(unit));
}

/**
 * 次のレベルまでの EXP（最大レベルなら null）。
 * @param {{ level: number, exp: number }} unit
 * @returns {number | null}
 */
function expToNext(unit) {
  return unit.level < LEVEL.maxLevel ? expForNext(unit.level) - unit.exp : null;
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
