// 中ボスの技の役割（GD 275 章）: はさみ撃ち（pincer）、壁や駒へのぶつけ（bump）、使ったあとの守り（brace）。数値は data/skills.js の各技の項目。敵が使っても仲間が使っても同じ。
import { SYNERGY_TEXT } from "../data/hero-synergy.js";
import { MESSAGES } from "../data/messages.js";
import { bearing, centerOf, contact, covers, distance } from "./body.js";
import { addBuff } from "./buffs.js";
import { wardsAilments } from "./gear-effects.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { alive, nameOf, refOf } from "./skill-strike.js";
import { addAilment } from "./skills.js";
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

/** 今 t に使ったときの威力（はさめば pincer） @param {GameState} state @param {Unit} user @param {Unit} t @param {Skill} skill @returns {number} */
export function strikePower(state, user, t, skill) {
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
