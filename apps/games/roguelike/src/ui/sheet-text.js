// ステータス画面の文字の中身（GD 11 章）: 自分の Sheet と、仲間のカードに足す行。カードの中身は ui/card-model.js。DOM を使わない。
import { heroName } from "../core/hero-name.js";
import { TEXT, IV_STARS } from "../data/view.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { LEVEL, SATIETY } from "../data/rules.js";
import { equipBonus, playerPower } from "../core/effective.js";
import { critChance, evadeChance, hitChance } from "../core/gear-effects.js";
import { expForNext } from "../core/progress.js";
import { countOf } from "../core/level-choice.js";
import { passiveFull, passiveSide, passiveTotal } from "../core/passive-effects.js";
import { passiveById } from "../data/passives.js";
import { effectLines } from "./effects.js";
import { PLAY_TEXT } from "../data/play-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Ally} Ally */
/** @typedef {{ title: string, heroTitle: string | null, lines: string[], passives: PassiveRow[], effects: string[], record: string }} Sheet 見出し（名前）、名乗っている称号、能力値などの行、パッシブ、一時的な効果（なければ空）、冒険の記録 */
/** @typedef {{ id: string, name: string, short: string, total: string, count: number, max: number, mark: string, tip: string }} PassiveRow パッシブの表の 1 行: 短い効果、今の合計（数字のないものは空）、重ねた数と上限、「3/5」か「最大」、説明の全文 */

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
 * 自分のステータス: レベル・EXP（次まで）・HP・満腹度・能力値と、パッシブ・一時的な効果・冒険の記録。技は画面のボタンの説明で見る（GD 235 章）。
 * @param {GameState} state
 * @returns {Sheet}
 */
export function playerSheet(state) {
  const p = state.player;
  const stats = playerPower(state);
  return {
    title: heroName(state),
    heroTitle: state.heroTitle ?? null,
    lines: [
      levelLine(p),
      `${TEXT.sheetHp(p.hp, stats.hp)}　${TEXT.sheetSatiety(p.satiety, SATIETY.max)}`,
      TEXT.sheetStats(stats, equipBonus(p.equipment)),
      TEXT.sheetLuck(critChance(state, p), hitChance(state, p), evadeChance(state, p)),
    ],
    passives: passiveRows(p.passives),
    effects: effectLines(state, p),
    record: TEXT.sheetRecord(state),
  };
}

/**
 * 仲間のステータス画面で、カードの下に足す行: EXP（次まで）・スキルを使うか。
 * @param {Ally} ally
 * @returns {string[]}
 */
export function allyNotes(ally) {
  return [CARD_TEXT.exp(ally.exp, expToNext(ally)), TEXT.sheetUseSkills(ally.useSkills)];
}

/**
 * 主人公のパッシブの表の中身（身につけた順）。合計は実際に効く量（core の passiveTotal と passiveSide）から作る。
 * @param {string[]} [passives]
 * @returns {PassiveRow[]}
 */
export function passiveRows(passives = []) {
  return [...new Set(passives)].map((id) => {
    const p = passiveById(id);
    const count = countOf(passives, id);
    const total = p.total?.(passiveTotal({ passives }, id), passiveSide({ passives }, p.effect), passiveFull({ passives }, p.effect)) ?? "";
    return { id, name: p.name, short: p.short, total, count, max: p.max, mark: PLAY_TEXT.passiveCount(count, p.max), tip: PLAY_TEXT.passiveTip(p.name, count, p.max, p.desc, total) };
  });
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
