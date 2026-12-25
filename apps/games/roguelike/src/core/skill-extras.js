// 技の役割（GD 275・276 章）: はさみ撃ち（pincer）、壁や駒へのぶつけ（bump）、使ったあとの守り（brace）、状態異常の相手への威力（versus）、味方との入れ替わり（trade）、糸の引き寄せ。項目の説明は data/skill-roles.js、数値は data/skills.js の各技。
import { SYNERGY_TEXT } from "../data/hero-synergy.js";
import { MESSAGES } from "../data/messages.js";
import { ROLE_TEXT } from "../data/skill-roles.js";
import { bearing, canReach, canStepBody, centerOf, contact, covers, distance, sizeOf } from "./body.js";
import { addBuff } from "./buffs.js";
import { unitPower } from "./effective.js";
import { wardsAilments } from "./gear-effects.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { isStrongFoe } from "./monster.js";
import { alive, nameOf, refOf, rooted } from "./skill-strike.js";
import { addAilment, hasAnyAil } from "./skills.js";
import { isBlocked } from "./units.js";
import { canSee } from "./vision.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./skill-strike.js").Unit} Unit */
/** @typedef {import("./skill-strike.js").Skill} Skill */

/** user から見た味方（user は除く）。主人公も数える。敵なら、影・化けた敵・土の中の敵は除く @param {GameState} state @param {Unit} user @returns {Unit[]} */
function friendsOf(state, user) {
  const foes = /** @type {Unit[]} */ (state.monsters);
  return foes.includes(user) ? state.monsters.filter((m) => m !== user && aimable(m)) : [state.player, ...state.allies].filter((u) => u !== user);
}

/**
 * t をはさんで user のちょうど反対側のマス（斜めも。t が大きければ体を抜けた先）に、user の味方がいるか。
 * @param {GameState} state
 * @param {Unit} user
 * @param {Unit} t
 * @returns {boolean}
 */
export function pincered(state, user, t) {
  const v = bearing(user, t);
  if (v.x === 0 && v.y === 0) return false;
  let { to } = contact(user, t);
  while (covers(t, to)) to = { x: to.x + v.x, y: to.y + v.y };
  return friendsOf(state, user).some((f) => covers(f, to));
}

/** 今 t に使ったときの威力（はさめば pincer、versus の状態異常ならその威力） @param {GameState} state @param {Unit} user @param {Unit} t @param {Skill} skill @returns {number} */
export function strikePower(state, user, t, skill) {
  if (skill.versus && hasAnyAil(t, skill.versus.ail)) return skill.versus.power;
  return (skill.pincer && pincered(state, user, t) ? skill.pincer : skill.power) ?? 1;
}

/**
 * 効果を与える順。何体も押して壁に当てる技は、遠い相手から、同じ距離なら上の行・左から（並びの順番で結果が変わらないように）。ほかの技は並びのまま。
 * @param {Unit} user
 * @param {readonly Unit[]} targets
 * @param {Skill} skill
 * @returns {readonly Unit[]}
 */
export function strikeOrder(user, targets, skill) {
  if (!skill.bump || targets.length < 2) return targets;
  return [...targets].sort((a, b) => distance(user, b) - distance(user, a) || a.y - b.y || a.x - b.x);
}

/** 押した t が壁か駒にぶつかった: 足が turns ターン止まる（状態異常を防ぐなら止まらない） @param {GameState} draft @param {Unit} t @param {number} turns @param {string} source 技の id */
export function bumpInto(draft, t, turns, source) {
  pushEvent(draft, { kind: "crash", at: centerOf(t), unit: refOf(draft, t) });
  if (wardsAilments(t)) return;
  addAilment(t, "bind", turns, source);
  pushLog(draft, SYNERGY_TEXT.bump(nameOf(draft, t)));
}

/** 使ったあと、自分と brace.range マス以内の味方の能力を上げる（外れても働く） @param {GameState} draft @param {Unit} user @param {Skill} skill */
export function braceUp(draft, user, skill) {
  const { brace } = skill;
  if (!brace || draft.status !== "playing" || user.hp <= 0 || !alive(draft, user)) return;
  for (const u of [user, ...friendsOf(draft, user).filter((f) => distance(user, f) <= brace.range && canSee(draft.map, user, f))]) {
    addBuff(u, { ...brace.buff, turns: brace.turns });
    pushEvent(draft, { kind: "effect", at: centerOf(u), effect: "boost" });
    pushLog(draft, MESSAGES.skillBuff(nameOf(draft, u)));
  }
}

/** b が a から range マス以内か（隣なら壁の角を挟まない。離れていれば見えている） @param {GameState} state @param {Unit} a @param {Unit} b @param {number} range */
const within = (state, a, b, range) => canReach(state.map, a, b) || (range > 1 && distance(a, b) <= range && canSee(state.map, a, b));

/**
 * 今 user が trade の技を当てたら入れ替わる味方（いなければ null）: 相手が近くにいて、HP の割合が自分より高い味方のうち、いちばん高い者（同じなら並びの先）。
 * 主人公、大きさの違う者、足止め中の者、中ボス・ぬし専用モンスター・予告中の敵とは入れ替わらない。自分が足止め中でも入れ替わらない。
 * @param {GameState} state
 * @param {Unit} user
 * @param {Skill} skill
 * @returns {Unit | null}
 */
export function tradePartner(state, user, skill) {
  const { trade } = skill;
  if (!trade || user.ail.bind > 0) return null;
  const isEnemy = /** @type {Unit[]} */ (state.monsters).includes(user);
  const foes = isEnemy ? [state.player, ...state.allies] : state.monsters.filter(aimable);
  if (!foes.some((f) => within(state, user, f, trade.threat))) return null;
  const ratio = (/** @type {Unit} */ u) => u.hp / unitPower(state, u).hp;
  const fixed = (/** @type {Unit} */ u) => isEnemy && (isStrongFoe(/** @type {import("./monster.js").Monster} */ (u)) || Boolean(/** @type {import("./monster.js").Monster} */ (u).omen));
  const able = friendsOf(state, user).filter((u) => u !== state.player && sizeOf(u) === sizeOf(user) && !(u.ail.bind > 0) && !fixed(u) && within(state, user, u, trade.range) && ratio(u) > ratio(user));
  return able.sort((a, b) => ratio(b) - ratio(a))[0] ?? null;
}

/** 条件を満たす味方がいれば、場所を入れ替える @param {GameState} draft @param {Unit} user @param {Skill} skill */
export function tradePlaces(draft, user, skill) {
  if (user.hp <= 0 || !alive(draft, user)) return;
  const friend = tradePartner(draft, user, skill);
  if (!friend) return;
  const { x, y } = user;
  Object.assign(user, { x: friend.x, y: friend.y });
  Object.assign(friend, { x, y });
  for (const u of [user, friend]) pushEvent(draft, { kind: "effect", at: centerOf(u), effect: "warp" });
  pushLog(draft, ROLE_TEXT.traded(nameOf(draft, user), nameOf(draft, friend)));
}

/**
 * t を user のほうへ cells マスまで引き寄せる（隣まで）。隣までの道が壁か駒でふさがっていれば、少しも動かさない。中ボス・大ボスと、潜っている敵は動かない。
 * @param {GameState} draft
 * @param {Unit} user
 * @param {Unit} t
 * @param {number} cells
 */
export function reelIn(draft, user, t, cells) {
  if (rooted(draft, t)) return;
  /** @type {import("@kit/grid").Point[]} */
  const way = [];
  const { size } = /** @type {import("./body.js").Body} */ (t);
  for (let at = { x: t.x, y: t.y, size }; distance(user, at) > 1;) {
    const v = bearing(at, user);
    const to = { x: at.x + v.x, y: at.y + v.y };
    if (!canStepBody(draft.map, at, to) || isBlocked(draft, t, to)) return;
    way.push(to);
    at = { ...to, size };
  }
  const end = way[Math.min(cells, way.length) - 1];
  if (end) Object.assign(t, end);
}
