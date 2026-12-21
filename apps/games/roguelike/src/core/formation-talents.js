// 隊列は state.allies の並び。マップ上の距離は連携や援護が届くかにだけ使う。
import { FORMATION_TAUNT } from "../data/talents.js";
import { distance } from "./body.js";
import { talentAmount } from "./talents.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally | import("./reduce.js").Player} PartyUnit */

/** 先頭にいる盾役は敵から近くにいるものとして狙われる。 @param {GameState | undefined} state @param {object} unit */
export function formationTaunt(state, unit) {
  const lead = state?.allies[0];
  return lead === unit && lead.hp > 0 && talentAmount(lead, "formationGuard") > 0 ? FORMATION_TAUNT : 0;
}

/** 隊列の位置と間合いによるダメージ倍率。 @param {GameState} state @param {PartyUnit} unit @param {Monster} target @param {import("../data/skills.js").Skill} [skill] */
export function formationAttackRate(state, unit, target, skill) {
  const i = state.allies.findIndex((ally) => ally === unit);
  if (i < 1) return 1;
  const before = state.allies[i - 1];
  const after = state.allies[i + 1];
  const link = talentAmount(unit, "formationLink");
  if (link && before.hp > 0 && after && after.hp > 0 && distance(unit, before) <= 1 && distance(unit, after) <= 1) return 1 + link;
  if (!after && skill?.leap) return 1 + talentAmount(unit, "formationDive");
  const cover = talentAmount(unit, "formationCover");
  if (cover && before.hp > 0 && (!skill || skill.kind === "ranged") && distance(unit, target) > 1 && !roomAt(state.map, unit)) return 1 + cover;
  return 1;
}

/** 先頭の構えと、1つ後ろの仲間による通路での援護。 @param {GameState} state @param {object} unit */
export function formationGuardRate(state, unit) {
  const i = state.allies.findIndex((ally) => ally === unit);
  if (i < 0) return 1;
  const ally = state.allies[i];
  const after = state.allies[i + 1];
  const lead = i === 0 ? talentAmount(ally, "formationGuard") : 0;
  const shelter = after && after.hp > 0 && distance(after, ally) <= 1 && !roomAt(state.map, after) ? talentAmount(after, "formationShelter") : 0;
  return (1 - lead) * (1 - shelter);
}
