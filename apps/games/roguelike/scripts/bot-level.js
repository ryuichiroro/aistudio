// 自動プレイのレベルアップの選び方（GD 47 章）: 技を持てるだけ（HERO_SKILLS.max）覚え、そのあとはパッシブを選ぶ。
import { HERO_SKILLS, skillById } from "../src/data/skills.js";

/** 自動プレイが使いこなせないので、選ばない種類の技 */
const UNUSED_KINDS = ["dash", "summon"];

/**
 * レベルアップで選ぶもの。
 * @param {import("../src/core/reduce.js").GameState} s
 * @param {readonly import("../src/core/level-choice.js").LevelOption[]} options
 * @param {string} [wanted] 候補に出たら、技が埋まっていても必ず選ぶ技の id（計測の skill=）
 * @returns {number} options の番目
 */
export function levelPick(s, options, wanted) {
  const forced = wanted === undefined ? -1 : options.findIndex((o) => o.kind === "skill" && o.id === wanted);
  if (forced >= 0) return forced;
  const skill = options.findIndex((o) => o.kind === "skill" && !UNUSED_KINDS.includes(skillById(o.id).kind));
  const passive = options.findIndex((o) => o.kind === "passive");
  return Math.max(0, s.player.skills.length < HERO_SKILLS.max && skill >= 0 ? skill : passive);
}
