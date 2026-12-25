// 主人公のスキルを使う（GD 21.1）: 相手の決め方と、主人公専用の効果（partyHeal・summon・daunt・dash・swap・incite）。ほかの種類の効果は skill-ai.js の useSkill と共通。
import { heroName } from "./hero-name.js";
import { isDir, step } from "@kit/grid";
import { HERO_SKILLS, skillById } from "../data/skills.js";
import { HERO_KIT_TEXT } from "../data/heroes.js";
import { MESSAGES } from "../data/messages.js";
import { FLOORS } from "../data/rules.js";
import { TILE } from "../data/dungeon.js";
import { canReach, centerOf, covers, distance } from "./body.js";
import { canStep, tileAt } from "./map.js";
import { isOccupied } from "./units.js";
import { addAilment, burnStage, noAilments } from "./skills.js";
import { noticeFoot } from "./items.js";
import { enterCell, stepInPath } from "./step-in.js";
import { swapSkill } from "./hero-swap.js";
import { incite, inciteFoes } from "./quarry.js";
import { openEncore } from "./hero-arts.js";
import { heroSight } from "./vision.js";
import { allyPower, playerPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { freeCellNear } from "./allies.js";
import { cooldownOf, wardsAilments } from "./gear-effects.js";
import { healPower } from "./passive-effects.js";
import { afterSkill, beforeSkill } from "./hero-synergy.js";
import { useSkill } from "./skill-ai.js";
import { ailTurns, refOf } from "./skill-strike.js";
import { isStrongFoe } from "./monster.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("./skill-ai.js").Unit} Unit */
/** @typedef {import("./monster.js").Ally} Ally */

/**
 * スキルを使うときに向きを選ぶか（strike・ranged・status・dash と、仲間がいないときの swap）。
 * @param {string} id スキルの id
 * @param {Pick<GameState, "allies">} state
 * @returns {boolean}
 */
export function skillNeedsDir(id, state) {
  const { kind } = skillById(id);
  return HERO_SKILLS.aimed.includes(kind) || (kind === "swap" && state.allies.length === 0);
}

/**
 * スキルを使う相手（自分か仲間 1 体）を選べるか（heal。GD 45 章。swap は仲間だけ）。
 * @param {string} id スキルの id
 * @returns {boolean}
 */
export function skillPicksFriend(id) {
  return ["heal", "swap"].includes(skillById(id).kind);
}

/** 使うときに敵 1 体を指すスキルか（incite。GD 249.4） @param {string} id @returns {boolean} */
export const skillPicksFoe = (id) => skillById(id).kind === "incite";

/** 届く相手がいないときにログへ出す理由 @param {GameState} state @param {Readonly<import("../data/skills.js").Skill>} skill @returns {string} */
export function noTargetText(state, skill) {
  if (skill.kind === "incite") return HERO_KIT_TEXT.inciteNone(skill.name, state.allies.length === 0, skill.range ?? 1);
  return skill.kind === "swap" && state.allies.length > 0 ? HERO_KIT_TEXT.swapFar(skill.name, skill.range ?? 1) : MESSAGES.skillNoTarget(skill.name);
}

/**
 * 主人公の slot 番目のスキルの相手。使えない（スキルがない・クールタイム中・向きが要るのに無い）なら null、届く相手がいなければ空の配列。
 * strike は dir の隣の敵（踏み込む技 stepIn は、詰めれば届く最初の敵）、ranged・status は dir へまっすぐ range マスまでの最初の敵（味方は越える。壁で止まる）、area・daunt は range 以内の見えている敵すべて、
 * heal は friend（主人公か、range 以内の仲間の id）、buff は自分と range 以内の仲間、partyHeal は自分と仲間全員、summon は range より離れた仲間、
 * swap は friend（range 以内の仲間の id。壁や駒は問わない）。仲間が 1 体もいなければ、dir へ alone マスまで移れるときの自分。incite は friend（指した敵の id）。
 * @param {GameState} state
 * @param {number} slot
 * @param {Dir} [dir]
 * @param {"player" | number} [friend]
 * @returns {Unit[] | null}
 */
export function heroSkillTargets(state, slot, dir, friend = "player") {
  const s = state.player.skills[slot];
  if (!s || s.cd > 0) return null;
  const skill = skillById(s.id);
  const p = state.player;
  if (skillNeedsDir(s.id, state) && !isDir(dir)) return null;
  const range = skill.range ?? 1;
  const seen = state.monsters.filter(heroSight(state));
  switch (skill.kind) {
    case "strike": {
      if (skill.stepIn) {
        const { foe } = stepInPath(state, skill.stepIn, /** @type {Dir} */ (dir));
        return foe ? [foe] : [];
      }
      const to = step(p, /** @type {Dir} */ (dir));
      return canStep(state.map, p, to) ? seen.filter((m) => covers(m, to)) : [];
    }
    case "ranged":
    case "status": {
      let at = { x: p.x, y: p.y };
      /** @type {Unit[]} */
      const hit = [];
      for (let i = 0; i < range; i++) {
        const next = step(at, /** @type {Dir} */ (dir));
        if (!canStep(state.map, at, next)) break;
        at = next;
        const m = seen.find((u) => covers(u, at));
        if (m && !hit.includes(m)) hit.push(m);
        if (m && !skill.pierce) break;
      }
      return hit;
    }
    case "dash":
      return dashCell(state, range, /** @type {Dir} */ (dir)) ? [p] : [];
    case "swap":
      if (state.allies.length === 0) return dashCell(state, skill.alone ?? 1, /** @type {Dir} */ (dir)) ? [p] : [];
      return state.allies.filter((a) => a.id === friend && distance(p, a) <= range);
    case "incite":
      return inciteFoes(state, range).filter((m) => m.id === friend);
    case "area":
    case "daunt":
      return seen.filter((m) => distance(p, m) <= range && (range > 1 || canReach(state.map, p, m)));
    case "heal":
      return friend === "player" ? [p] : state.allies.filter((a) => a.id === friend && distance(p, a) <= range);
    case "buff":
      return [p, ...state.allies.filter((a) => distance(p, a) <= range)];
    case "partyHeal":
      return [p, ...state.allies];
    case "summon":
      return state.allies.filter((a) => distance(p, a) > range);
  }
  return [];
}

/**
 * 影渡りで着くマス: dir へ range マスまで（壁で止まる。駒は飛び越える）のうち、いちばん遠い空いたマス。なければ null。
 * @param {GameState} state
 * @param {number} range
 * @param {Dir} dir
 * @returns {import("@kit/grid").Point | null}
 */
export function dashCell(state, range, dir) {
  let at = { x: state.player.x, y: state.player.y };
  let best = null;
  for (let i = 0; i < range; i++) {
    const next = step(at, dir);
    if (!canStep(state.map, at, next)) break;
    at = next;
    if (!isOccupied(state, at)) best = at;
  }
  return best;
}

/**
 * 主人公が slot 番目のスキルを使う（heroSkillTargets が空でない配列のときだけ呼ぶ）。クールタイムを入れ、効果を出す。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} slot
 * @param {Dir} [dir]
 * @param {"player" | number} [friend]
 * @param {boolean} [pickup] 踏み込んだ・入れ替わったマスのアイテムを拾うか（move の pickup と同じ）
 */
export function useHeroSkill(draft, rng, slot, dir, friend, pickup) {
  const targets = /** @type {Unit[]} */ (heroSkillTargets(draft, slot, dir, friend));
  const s = draft.player.skills[slot];
  const skill = skillById(s.id);
  const landing = skill.stepIn ? stepInPath(draft, skill.stepIn, /** @type {Dir} */ (dir)).to : null;
  if (landing) enterCell(draft, landing, pickup); // 先に詰めるので、このあとは隣を打つ技と同じ（GD 249 章）
  const plan = beforeSkill(draft, skill, targets); // 相性（GD 165 章）
  if (!["partyHeal", "summon", "daunt", "dash", "swap", "incite"].includes(skill.kind)) {
    useSkill(draft, rng, draft.player, { slot, targets }, false);
    afterSkill(draft, skill, targets, plan);
    openEncore(draft, skill, targets);
    return;
  }
  s.cd = cooldownOf(draft.player, skill.cooldown, skill.steady);
  const p = draft.player;
  pushLog(draft, MESSAGES.skillUsed(heroName(draft), skill.name));
  pushEvent(draft, { kind: "skill", at: { x: p.x, y: p.y }, unit: "player", skill: skill.id });
  if (skill.kind === "partyHeal") {
    for (const u of /** @type {(import("./reduce.js").Player | Ally)[]} */ (targets)) {
      const max = u === p ? playerPower(draft).hp : allyPower(/** @type {Ally} */ (u)).hp;
      const amount = Math.max(0, Math.min(max - u.hp, healPower(p, max * (skill.power ?? 0), u)));
      u.hp += amount;
      if (skill.cure) u.ail = noAilments();
      if (skill.ward) u.ward = skill.ward + 1; // このターンの終わりにも 1 減る
      pushEvent(draft, { kind: "heal", unit: u === p ? "player" : /** @type {Ally} */ (u).id, amount });
    }
    pushLog(draft, skill.cure ? MESSAGES.partyCleansed : MESSAGES.partyHealed);
  } else if (skill.kind === "dash") {
    const to = dashCell(draft, skill.range ?? 1, /** @type {Dir} */ (dir));
    if (!to) return;
    pushEvent(draft, { kind: "effect", at: { x: p.x, y: p.y }, effect: "warp" });
    p.x = to.x;
    p.y = to.y;
    pushEvent(draft, { kind: "effect", at: to, effect: "warp" });
    noticeFoot(draft);
    draft.stairsPrompt = tileAt(draft.map, to) === TILE.stairs && draft.floor < FLOORS.last;
  } else if (skill.kind === "swap") {
    swapSkill(draft, draft.allies.find((a) => a === targets[0]), draft.allies.length > 0 ? null : dashCell(draft, skill.alone ?? 1, /** @type {Dir} */ (dir)), pickup);
  } else if (skill.kind === "incite") {
    incite(draft, /** @type {import("./monster.js").Monster} */ (targets[0]), skill);
  } else if (skill.kind === "summon") {
    for (const a of /** @type {Ally[]} */ (targets)) {
      const to = freeCellNear(draft, p);
      if (!to) break;
      pushEvent(draft, { kind: "effect", at: { x: a.x, y: a.y }, effect: "warp" });
      a.x = to.x;
      a.y = to.y;
      a.goal = null;
      pushEvent(draft, { kind: "effect", at: { x: a.x, y: a.y }, effect: "warp" });
    }
    pushLog(draft, MESSAGES.summoned(targets.length));
  } else {
    const ail = /** @type {import("../data/skills.js").Ailment} */ (skill.ail);
    for (const m of targets) {
      if (wardsAilments(m)) continue;
      addAilment(m, ail, ailTurns(skill, isStrongFoe(/** @type {import("./monster.js").Monster} */ (m))), skill.id, skill.burnUp);
      pushEvent(draft, { kind: "effect", at: centerOf(m), effect: ail, ...(ail === "burn" ? { stage: burnStage(m), unit: refOf(draft, m) } : {}) });
    }
    pushLog(draft, MESSAGES.daunted(targets.length));
  }
  openEncore(draft, skill, targets);
}
