// 隊列は state.allies の並び。マップ上の距離は連携や援護が届くかにだけ使う。
import { TILE } from "../data/dungeon.js";
import { FORMATION_HEAL_INTERVAL, FORMATION_TAUNT } from "../data/talents.js";
import { canReach, distance } from "./body.js";
import { allyPower } from "./effective.js";
import { legendAttack, legendCheer, legendGuard } from "./legend-talents.js";
import { tileAt } from "./map.js";
import { talentAmount } from "./talents.js";
import { isOccupied } from "./units.js";
import { roomAt } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally | import("./reduce.js").Player} PartyUnit */

/** 敵が狙うときの距離補正。先頭の盾役は近く、隠れた仲間は遠くにいるとみなす。 @param {GameState | undefined} state @param {object} unit */
export function formationTaunt(state, unit) {
  if (!state) return 0;
  const i = state.allies.findIndex((ally) => ally === unit);
  if (i < 0) return 0;
  const ally = state.allies[i];
  const guard = i === 0 && ally.hp > 0 && talentAmount(ally, "formationGuard") > 0 ? FORMATION_TAUNT : 0;
  const shade = i > 0 && i === state.allies.length - 1 ? talentAmount(ally, "formationShade") : 0;
  const veil = Math.max(0, ...[state.allies[i - 1], state.allies[i + 1]].map((near) =>
    near && near.hp > 0 && distance(near, ally) <= 1 ? talentAmount(near, "formationVeil") : 0));
  return guard - Math.max(shade, veil);
}

/** 隊列の位置と間合いによるダメージ倍率。 @param {GameState} state @param {PartyUnit} unit @param {Monster} target @param {import("../data/skills.js").Skill} [skill] */
export function formationAttackRate(state, unit, target, skill) {
  const i = state.allies.findIndex((ally) => ally === unit);
  if (i < 0) return 1;
  const cheer = (1 + legendAttack(state, i)) * (1 + Math.max(legendCheer(state, i), ...[i - 1, i + 1]
    .filter((j) => j > 0 && j < state.allies.length - 1)
    .map((j) => {
      const supporter = state.allies[j];
      const rate = talentAmount(supporter, "formationCheer");
      return rate && supporter.hp > 0 && canReach(state.map, supporter, unit) ? rate : 0;
    })));
  if (i === 0) return cheer;
  const before = state.allies[i - 1];
  const after = state.allies[i + 1];
  const link = talentAmount(unit, "formationLink");
  if (link && before.hp > 0 && after && after.hp > 0 && distance(unit, before) <= 1 && distance(unit, after) <= 1) return cheer * (1 + link);
  if (!after) {
    const dive = skill?.leap ? talentAmount(unit, "formationDive") : 0;
    const fang = skill?.leap || skill?.kind === "strike" || (!skill && distance(unit, target) <= 1) ? talentAmount(unit, "formationFang") : 0;
    if (dive || fang) return cheer * (1 + dive + fang);
  }
  const cover = talentAmount(unit, "formationCover");
  if (cover && before.hp > 0 && (!skill || skill.kind === "ranged") && distance(unit, target) > 1 && !roomAt(state.map, unit)) return cheer * (1 + cover);
  return cheer;
}

/** 回復役の前後で手が届く仲間を、自然回復と同じくターンの終わりに回復する。 @param {GameState} draft */
export function formationHeal(draft) {
  if (draft.turn % FORMATION_HEAL_INTERVAL !== 0) return;
  for (const [i, ally] of draft.allies.entries()) {
    const amount = talentAmount(ally, "formationHeal");
    if (!amount || ally.hp <= 0) continue;
    for (const near of [draft.allies[i - 1], draft.allies[i + 1]]) {
      if (!near || near.hp <= 0 || !canReach(draft.map, ally, near)) continue;
      const max = allyPower(near).hp;
      if (near.hp < max) near.hp = Math.min(max, near.hp + amount);
    }
  }
}

/** 先頭にいる仲間の、引き寄せるスキルの追加距離。 @param {GameState} state @param {object} unit */
export function formationPullBonus(state, unit) {
  return state.allies[0] === unit ? talentAmount(unit, "formationLure") : 0;
}

/** 先頭以外の仲間が通路を移動したあと、空いた床に隊の糸を残す。 @param {GameState} draft @param {import("./monster.js").Ally} ally @param {import("@kit/grid").Point} from */
export function leaveFormationWeb(draft, ally, from) {
  const turns = talentAmount(ally, "formationWeb");
  if (!turns || ally.hp <= 0 || draft.allies.indexOf(ally) < 1 || (ally.x === from.x && ally.y === from.y)) return;
  if (roomAt(draft.map, from) || tileAt(draft.map, from) !== TILE.floor || isOccupied(draft, from)) return;
  const marks = draft.marks ?? [];
  if (marks.some((mark) => (mark.kind === "web" && mark.ours) || (mark.x === from.x && mark.y === from.y))) return;
  marks.push({ kind: "web", x: from.x, y: from.y, t: turns, ours: true });
  draft.marks = marks;
}

/** 先頭の構えと、1つ後ろの仲間による通路での援護。 @param {GameState} state @param {object} unit */
export function formationGuardRate(state, unit) {
  const i = state.allies.findIndex((ally) => ally === unit);
  if (i < 0) return 1;
  const ally = state.allies[i];
  const after = state.allies[i + 1];
  const lead = i === 0 ? talentAmount(ally, "formationGuard") : 0;
  const shelter = after && after.hp > 0 && distance(after, ally) <= 1 && !roomAt(state.map, after) ? talentAmount(after, "formationShelter") : 0;
  return (1 - lead) * (1 - Math.max(shelter, legendGuard(state, i)));
}
