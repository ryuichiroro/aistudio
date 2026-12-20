// 強化合成（GD 176 章）: 仲間 1 体に、申し出の個体か別の仲間を合わせて強くする。失敗はない。1 ターン使う。
import { LEARNSETS, SKILL_RULES, skillById } from "../data/skills.js";
import { ALLY_SKILLS } from "../data/ally-skills.js";
import { NUSHI_SKILLS } from "../data/nushi.js";
import { speciesById } from "../data/monsters.js";
import { STAT_KEYS } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { FUSE_GOALS } from "../data/achievements.js";
import { FUSE, FUSE_TEXT } from "../data/fuse.js";
import { allyFromOffer, takeOffer } from "./allies.js";
import { allyPower } from "./effective.js";
import { returnEquipment } from "./equipment.js";
import { heroName } from "./hero-name.js";
import { pushEvent, pushLog } from "./log.js";
import { monsterName } from "./monster.js";
import { slotSkill } from "./skills.js";
import { isTopRank } from "./stats.js";
import { playTurn } from "./turn.js";
import { trimSkills } from "./ally-class.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** 受け継ぐもの: 個体値 1 つ、スキル 1 つ（枠が埋まっていれば forget 番目を忘れる）。なしは null @typedef {{ iv: import("../data/monsters.js").StatKey | null, skill: string | null, forget: number | null }} FusePlan */
/** 素材: 仲間の id か、申し出の個体 @typedef {number | "offer"} Material */
/** @typedef {{ type: "fuse", base: number, material: Material, plan: FusePlan }} FuseAction */

/** 個体値もスキルも受け継がない @type {Readonly<FusePlan>} */
const NOTHING = Object.freeze({ iv: null, skill: null, forget: null });

const uniqueSkills = new Set(Object.values(NUSHI_SKILLS));
/** 受け継げるスキル: だれかがレベルで覚えるもの。ぬしの特技とボスの技は入らない */
const inheritable = new Set([...Object.values(LEARNSETS).flatMap((l) => (l.learn ?? []).map((c) => c.id)), ...Object.values(ALLY_SKILLS).flatMap((g) => g.map((s) => s.id))].filter((id) => !uniqueSkills.has(id)));

/** 素材の個体（申し出なら仲間にしたときの姿） @param {GameState} state @param {Material} material @returns {Ally | null} */
export function materialOf(state, material) {
  if (material === "offer") return state.offer ? allyFromOffer(state, state.offer) : null;
  return state.allies.find((a) => a.id === material) ?? null;
}

/** 強くする側（"offer" なら、入れ替えで迎える申し出の個体。GD 177 章） @param {GameState} state @param {Material} base @returns {Ally | null} */
export function baseOf(state, base) {
  const ally = materialOf(state, base);
  if (ally && base === "offer") trimSkills(ally); // 迎えたときに残るスキルで考える
  return ally;
}

/** @param {Ally} base @param {Ally} material @returns {boolean} 同じ系統か */
export function sameLineage(base, material) {
  return speciesById(base.species).lineage === speciesById(material.species).lineage;
}

/** 珍しい素材か: ボス・ぬし・S ランク以上・色違い（いくつ当てはまっても同じ） @param {Ally} material @returns {boolean} */
export function isRare(material) {
  const { boss, unique, lord } = speciesById(material.species);
  return Boolean(boss || unique || lord || material.nushi || material.shiny) || isTopRank(material.ivs);
}

/** 合成で上がる合成値: 素材の合成値 + 1 回分（上限まで。上限なら 0） @param {Ally} base @param {Ally} material @param {number} [up] 実績で増えた上がり幅（state.fuseUp） @returns {number} */
export function fuseGain(base, material, up = 0) {
  return Math.max(0, Math.min(FUSE.max - (base.fuse ?? 0), (material.fuse ?? 0) + FUSE.gain + up + (sameLineage(base, material) ? FUSE.sameLineage : 0) + (isRare(material) ? FUSE.rare : 0)));
}

/** 合成値が頂に届いた仲間か（名前が金色になり、称号が付く。GD 194 章） @param {{ fuse?: number }} ally @returns {boolean} */
export function isFusePeak(ally) {
  return (ally.fuse ?? 0) >= FUSE_GOALS.peak;
}

/** 素材のほうが高い個体値（差の大きい順） @param {Ally} base @param {Ally} material @returns {import("../data/monsters.js").StatKey[]} */
export function fuseIvs(base, material) {
  const gap = (/** @type {import("../data/monsters.js").StatKey} */ k) => material.ivs[k] - base.ivs[k];
  return STAT_KEYS.filter((k) => gap(k) > 0).sort((a, b) => gap(b) - gap(a));
}

/**
 * 素材から受け継げるスキル。up は base も持っていて、重ねて威力を上げるもの（威力のない技と、上限まで強めた技は出さない）。
 * @param {Ally} base
 * @param {Ally} material
 * @returns {{ id: string, up: boolean }[]}
 */
export function fuseSkills(base, material) {
  const own = (/** @type {string} */ id) => base.skills.find((s) => s.id === id);
  const usable = (/** @type {string} */ id) => inheritable.has(id) && (!own(id) || (skillById(id).power !== undefined && (own(id)?.plus ?? 0) < FUSE.skillMax));
  return material.skills.filter((s) => usable(s.id)).map(({ id }) => ({ id, up: own(id) !== undefined }));
}

/** 受け継ぐのに、忘れるスキルを選ぶ必要があるか @param {Ally} base @param {string | null} skill @returns {boolean} */
export function needsForget(base, skill) {
  return skill !== null && !base.skills.some((s) => s.id === skill) && base.skills.length >= SKILL_RULES.max;
}

/** はじめに選んでおくもの: 差のいちばん大きい個体値と、何も忘れずに済むスキル（重ねるものが先） @param {Ally} base @param {Ally} material @returns {FusePlan} */
export function defaultPlan(base, material) {
  const skills = fuseSkills(base, material).filter((s) => !needsForget(base, s.id));
  return { iv: fuseIvs(base, material)[0] ?? null, skill: (skills.find((s) => s.up) ?? skills[0])?.id ?? null, forget: null };
}

/** この組と選び方で合成できるか @param {Ally} base @param {Ally} material @param {FusePlan} plan @returns {boolean} */
export function planReady(base, material, plan) {
  if (base.id === material.id || fuseGain(base, material) === 0) return false;
  if (plan.iv !== null && !fuseIvs(base, material).includes(plan.iv)) return false;
  if (plan.skill !== null && !fuseSkills(base, material).some((s) => s.id === plan.skill)) return false;
  return needsForget(base, plan.skill) ? plan.forget !== null && base.skills[plan.forget] !== undefined : plan.forget === null;
}

/**
 * 合成したあとの仲間（元の仲間は変えない）。最大 HP が増えた分だけ HP も増える。
 * @param {Ally} base
 * @param {Ally} material
 * @param {FusePlan} plan
 * @param {number} [up] 実績で増えた上がり幅（state.fuseUp）
 * @returns {Ally}
 */
export function fusedAlly(base, material, plan, up = 0) {
  const { iv, skill, forget } = plan;
  const from = material.skills.find((s) => s.id === skill);
  const skills = base.skills.map((s) => (s.id === skill ? { ...s, plus: Math.min(FUSE.skillMax, (s.plus ?? 0) + 1) } : { ...s }));
  if (from && !skills.some((s) => s.id === skill)) {
    const slot = { id: from.id, cd: 0, ...(from.plus ? { plus: from.plus } : {}) };
    if (forget === null) skills.push(slot);
    else skills[forget] = slot;
  }
  const next = { ...base, fuse: (base.fuse ?? 0) + fuseGain(base, material, up), ivs: iv ? { ...base.ivs, [iv]: material.ivs[iv] } : { ...base.ivs }, skills };
  next.hp += Math.max(0, allyPower(next).hp - allyPower(base).hp);
  return next;
}

/**
 * 入れ替えで、今の仲間 id を素材にして申し出の個体を迎えられるか（plan がなければ合成値だけを渡す）。
 * @param {GameState} state
 * @param {number | undefined} id 入れ替えでなければ undefined
 * @param {FusePlan} [plan]
 * @returns {boolean}
 */
export function canMerge(state, id, plan = NOTHING) {
  if (id === undefined) return true;
  const base = baseOf(state, "offer");
  const material = materialOf(state, id);
  return base !== null && material !== null && planReady(base, material, plan);
}

/** 入れ替えで新しい仲間に素材の力を合わせる関数（answerOffer に渡す） @param {FusePlan} [plan] @param {number} [up] 実績で増えた上がり幅 @returns {(fresh: Ally, old: Ally) => Ally} */
export function mergeWith(plan = NOTHING, up = 0) {
  return (fresh, old) => fusedAlly(fresh, old, plan, up);
}

/**
 * 合成を行う（1 ターン使う）。できない組や選び方なら state をそのまま返す。申し出への返事の間は、申し出の個体だけを素材にできる。眠っていれば、眠ったまま 1 ターン過ぎる。
 * @param {GameState} state
 * @param {FuseAction} action
 * @returns {GameState}
 */
export function fuseAction(state, action) {
  const base = state.allies.find((a) => a.id === action.base);
  const material = materialOf(state, action.material);
  if (!base || !material || (action.material === "offer") !== Boolean(state.offer) || !planReady(base, material, action.plan)) return state;
  return playTurn(state, (draft) => {
    if (draft.player.ail.sleep > 0) { draft.player.ail.sleep -= 1; pushLog(draft, MESSAGES.asleep(heroName(draft))); return; }
    const index = draft.allies.findIndex((a) => a.id === base.id);
    const next = fusedAlly(draft.allies[index], material, action.plan, draft.fuseUp);
    draft.allies[index] = next;
    if (action.material === "offer") takeOffer(draft);
    else {
      const [gone] = draft.allies.splice(draft.allies.findIndex((a) => a.id === material.id), 1);
      pushEvent(draft, { kind: "effect", at: { x: gone.x, y: gone.y }, effect: "warp" });
      returnEquipment(draft, gone);
    }
    pushEvent(draft, { kind: "effect", at: { x: next.x, y: next.y }, effect: "boost" });
    pushLog(draft, FUSE_TEXT.done(monsterName(next), monsterName(material), next.fuse ?? 0));
    const slot = next.skills.find((s) => s.id === action.plan.skill);
    if (slot) pushLog(draft, FUSE_TEXT.skillDone(monsterName(next), slotSkill(slot).name));
  });
}
