// エピックの装備（GD 71 章）: 着けているかの判定。DOM を使わない。オーラ・演出・効果音が使う。
import { itemById } from "../data/items.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/equipment.js").Equipment} Equipment */

/**
 * エピックの装備をどれか着けているか。
 * @param {Equipment} equipment
 * @returns {boolean}
 */
export function wearsEpic(equipment) {
  return Object.values(equipment).some((id) => id !== null && itemById(id).rarity === "epic");
}

/**
 * その事実がエピックの武器を持つ者の攻撃（通常の攻撃と攻撃スキル。GD 107 章）の命中なら、武器の id（違えば null）。このターンに倒れた仲間は前の state から探す。
 * @param {import("../core/log.js").GameEvent} e
 * @param {GameState} next
 * @param {GameState} prev
 * @returns {string | null}
 */
export function epicWeaponOf(e, next, prev) {
  if (e.kind !== "attack" || !e.hit) return null;
  const unit = e.attacker === "player" ? next.player : [...next.allies, ...prev.allies].find((a) => a.id === e.attacker);
  const weapon = unit?.equipment.weapon ?? null;
  return weapon && itemById(weapon).rarity === "epic" ? weapon : null;
}

/**
 * 揺れ・フラッシュ・音を出す命中か: 何体にも当たるスキルでは最初の 1 体だけ（重なって強くなりすぎないように）。通常の攻撃はいつも true。
 * @param {readonly import("../core/log.js").GameEvent[]} events
 * @param {number} i 命中した攻撃の位置
 * @returns {boolean}
 */
export function leadsHits(events, i) {
  const e = events[i];
  if (e.kind !== "attack" || !e.skill) return true;
  return events.findIndex((x) => x.kind === "attack" && x.hit && x.skill === e.skill && x.attacker === e.attacker) === i;
}
