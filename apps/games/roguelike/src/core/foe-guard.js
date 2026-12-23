// 固有の戦い方（GD 164 章）のうち、攻撃を受けたときに働くもの: 反撃の構え（stance）と、隣の味方をかばう（guard）。自分の番の動きは foe-styles.js。
import { ALLY_STYLES, FOE_STYLES, STYLE_TEXT } from "../data/newcomers2.js";
import { speciesById } from "../data/monsters.js";
import { blame } from "./ally-danger.js";
import { damageEnemy, hurtParty } from "./actions.js";
import { canReach, centerOf, contact, distance } from "./body.js";
import { rollDamage } from "./combat.js";
import { monsterPower, unitPower } from "./effective.js";
import { heroName } from "./hero-name.js";
import { pushEvent, pushLog } from "./log.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {Player | Ally | Monster} Unit */

/**
 * その敵か仲間の固有の戦い方（なければ null）。中ボス・ぬし・ぬし専用モンスターとして出た敵は使わない。
 * @param {Unit} u
 * @returns {import("../data/newcomers2.js").FoeStyle | null}
 */
export function styleOf(u) {
  if (!("species" in u)) return null;
  if (!("equipment" in u) && (u.nushi || isStrongFoe(u))) return null;
  return speciesById(u.species).style ?? null;
}

/** @param {GameState} draft @param {Unit} u @returns {string} */
const nameOf = (draft, u) => ("species" in u ? unitName(draft, u) : heroName(draft));
/** @param {Unit} u @returns {import("./log.js").UnitRef} */
const refOf = (u) => ("species" in u ? u.id : "player");
/** 眠り・ひるみで動けないか @param {GameState} draft @param {Monster} m */
const helpless = (draft, m) => m.sleep > 0 || m.ail.sleep > 0 || m.dormant === true || m.stagger === draft.turn;

/**
 * 反撃の構えで、隣からの攻撃をはね返すか（眠り・ひるみで動けなければ、構えていてもふつうに当たる）。
 * @param {GameState} state
 * @param {Monster} m
 * @returns {boolean}
 */
export function braced(state, m) {
  return Boolean(m.stance) && !helpless(state, m);
}

/**
 * 反撃の構えをとっている敵に、隣から打ったとき: 攻撃は届かず、打った者が受けるダメージを返す（ログと演出も出す）。構えていない・動けない・離れた攻撃なら null（ふつうに当たる）。
 * @param {GameState} draft
 * @param {Rng} rng 返すときだけ進む
 * @param {Monster} m
 * @param {Player | Ally} attacker
 * @param {number} def 打った者の守り
 * @returns {number | null}
 */
export function stanceBack(draft, rng, m, attacker, def) {
  if (!braced(draft, m) || distance(m, attacker) > 1) return null;
  const damage = rollDamage(rng, monsterPower(m).atk * FOE_STYLES.stance.power, def);
  pushLog(draft, STYLE_TEXT.counter(unitName(draft, m), nameOf(draft, attacker), damage));
  pushEvent(draft, { kind: "counter", ...contact(m, attacker) });
  pushEvent(draft, { kind: "attack", ...contact(m, attacker), attacker: m.id, target: refOf(attacker), hit: true, damage });
  return damage;
}

/**
 * 反撃の戦い方を持つ仲間が、隣の敵 m の通常の攻撃を受けたあとのやり返し（rest ターンに 1 回。必ず当たる）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Player | Ally} target 打たれた者
 */
export function strikeBack(draft, rng, m, target) {
  if (!("species" in target) || styleOf(target) !== "stance" || (target.charge ?? 0) > 0 || target.ail.sleep > 0) return;
  if (draft.status !== "playing" || !draft.allies.includes(target) || !draft.monsters.includes(m) || !canReach(draft.map, target, m)) return;
  const damage = rollDamage(rng, unitPower(draft, target).atk * ALLY_STYLES.stance.power, monsterPower(m).def);
  target.charge = ALLY_STYLES.stance.rest;
  pushLog(draft, STYLE_TEXT.counter(unitName(draft, target), unitName(draft, m), damage));
  pushEvent(draft, { kind: "counter", ...contact(target, m) });
  pushEvent(draft, { kind: "attack", ...contact(target, m), attacker: target.id, target: m.id, hit: true, damage });
  damageEnemy(draft, rng, m, damage, target);
}

/**
 * t が受けるダメージの一部を、隣のかばう者（敵なら敵、味方なら仲間）が引き受ける。残りのダメージを返す。
 * かばう者どうしはかばい合わない。中ボス・大ボスはかばわれない。仲間は HP が少ないとかばわず、引き受けて倒れることもない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Unit} t 打たれた者
 * @param {number} damage
 * @param {Unit} by 打った者
 * @returns {number}
 */
export function shareHit(draft, rng, t, damage, by) {
  if (damage < 2 || styleOf(t) === "guard") return damage;
  const foe = draft.monsters.includes(/** @type {Monster} */ (t));
  if (foe && isStrongFoe(/** @type {Monster} */ (t))) return damage;
  const share = Math.floor(damage * FOE_STYLES.guard.share);
  /** @type {readonly Monster[]} */
  const side = foe ? draft.monsters : draft.allies;
  const g = side.find((u) => u !== t && styleOf(u) === "guard" && !helpless(draft, u) && distance(u, t) === 1
    && (foe || (u.hp > share && u.hp > unitPower(draft, u).hp * FOE_STYLES.guard.minHp)));
  if (!g) return damage;
  pushLog(draft, STYLE_TEXT.guard(unitName(draft, g), nameOf(draft, t), share));
  pushEvent(draft, { kind: "guard", from: centerOf(g), to: centerOf(t) });
  pushEvent(draft, { kind: "damage", at: centerOf(g), target: g.id, amount: share });
  if (foe) damageEnemy(draft, rng, g, share, /** @type {Player | Ally} */ (by));
  else hurtParty(draft, /** @type {Ally} */ (g), share, blame(/** @type {Monster} */ (by), "attack"));
  return damage - share;
}
