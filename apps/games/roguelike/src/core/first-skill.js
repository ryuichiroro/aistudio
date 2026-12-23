// 冒険の始めに選ぶ、最初の技（GD 223 章）。選ぶまではレベルアップの選択と同じ levelChoice で待つので、途中セーブにもそのまま残る。
import { createRng } from "@kit/rng";
import { FIRST_SKILL } from "../data/first-skill.js";
import { heroKit } from "../data/heroes.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./level-choice.js").LevelChoice} LevelChoice */
/** @typedef {import("../data/first-skill.js").FirstRole} FirstRole */

/**
 * シードから決まる最初の技の候補。使い方の違うものだけを、FIRST_SKILL.roles の順に並べる。冒険の乱数は進めない。
 * 主人公に合う技（data/heroes.js の first）があれば、そこから 1 つを必ず入れ、残りは違う使い方から選ぶ（GD 249 章）。
 * @param {number} seed
 * @param {import("../data/heroes.js").HeroId} [hero]
 * @returns {LevelChoice}
 */
export function firstSkillChoice(seed, hero) {
  const rng = createRng((seed ^ FIRST_SKILL.salt) >>> 0);
  const fits = heroKit(hero)?.first ?? [];
  const fit = fits.length > 0 ? rng.pick(fits) : null;
  const own = FIRST_SKILL.roles.find(({ skills }) => fit !== null && skills.includes(fit));
  const others = FIRST_SKILL.roles.filter((r) => r !== own);
  while (others.length > FIRST_SKILL.choices - (own ? 1 : 0)) others.splice(rng.int(0, others.length - 1), 1);
  const roles = FIRST_SKILL.roles.filter((r) => r === own || others.includes(r));
  return { level: FIRST_SKILL.level, options: roles.map((r) => ({ kind: "skill", id: r === own && fit ? fit : r.skills[rng.int(0, r.skills.length - 1)] })), pending: [] };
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
