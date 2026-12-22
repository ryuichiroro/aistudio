// 冒険の始めに選ぶ、最初の技（GD 223 章）。選ぶまではレベルアップの選択と同じ levelChoice で待つので、途中セーブにもそのまま残る。
import { createRng } from "@kit/rng";
import { FIRST_SKILL } from "../data/first-skill.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./level-choice.js").LevelChoice} LevelChoice */
/** @typedef {import("../data/first-skill.js").FirstRole} FirstRole */

/**
 * シードから決まる最初の技の候補。使い方の違うものだけを、FIRST_SKILL.roles の順に並べる。冒険の乱数は進めない。
 * @param {number} seed
 * @returns {LevelChoice}
 */
export function firstSkillChoice(seed) {
  const rng = createRng((seed ^ FIRST_SKILL.salt) >>> 0);
  const roles = [...FIRST_SKILL.roles];
  while (roles.length > FIRST_SKILL.choices) roles.splice(rng.int(0, roles.length - 1), 1);
  return { level: FIRST_SKILL.level, options: roles.map(({ skills }) => ({ kind: "skill", id: skills[rng.int(0, skills.length - 1)] })), pending: [] };
}

/**
 * 最初の技を選んでいるところか。
 * @param {Pick<GameState, "levelChoice">} state
 * @returns {boolean}
 */
export function choosingFirstSkill(state) {
  return state.levelChoice?.level === FIRST_SKILL.level;
}

/**
 * 候補の技の使い方。候補にない技は null。
 * @param {string} id
 * @returns {FirstRole | null}
 */
export function firstRoleOf(id) {
  return FIRST_SKILL.roles.find((r) => r.skills.includes(id))?.id ?? null;
}
