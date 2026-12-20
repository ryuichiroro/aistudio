// 大ボスを倒したときの勧誘（GD 184 章）。確率・回数・形態の重みは仮の値。仲間用の種族は boss-allies.js。
import { RETURNED_ALLY_TEXT } from "./strings.ja.js";

/**
 * bossRecruitChance 仲間になりたがる確率（捕獲率を上げるパッシブ・アイテム・クラスは効かない）、bossRecruitMaxPerRun 1 回の冒険での申し出の上限、
 * bossRecruitFormWeights 形態の数 → 形態ごとの重み（最初の形態から順）、bossRecruitOwnWeights 最初の形態の id → そのボスだけの重み（あれば優先）
 * @typedef {Readonly<{ bossRecruitChance: number, bossRecruitMaxPerRun: number, bossRecruitFormWeights: Readonly<Record<number, readonly number[]>>, bossRecruitOwnWeights: Readonly<Record<string, readonly number[]>> }>} BossRecruitRules
 */

/** @type {BossRecruitRules} */
export const BOSS_RECRUIT = Object.freeze({
  bossRecruitChance: 0.25,
  bossRecruitMaxPerRun: 1,
  bossRecruitFormWeights: Object.freeze({ 2: Object.freeze([70, 30]), 3: Object.freeze([60, 30, 10]) }),
  bossRecruitOwnWeights: Object.freeze({}),
});

export const BOSS_RECRUIT_TEXT = Object.freeze({
  /** @param {string} name */
  offer: (name) => `${name}はあなたの力を認め、次の旅に加わりたがっている`,
  note: RETURNED_ALLY_TEXT.bossNote,
  accept: RETURNED_ALLY_TEXT.bossAccept,
  /** @param {string} name */
  decline: (name) => `${name}は静かに去っていった。`,
});
