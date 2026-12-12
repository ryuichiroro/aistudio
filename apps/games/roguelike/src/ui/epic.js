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
 * その事実がエピックの武器による通常の攻撃の命中なら、武器の id（違えば null）。このターンに倒れた仲間は前の state から探す。
 * @param {import("../core/log.js").GameEvent} e
 * @param {GameState} next
 * @param {GameState} prev
 * @returns {string | null}
 */
export function epicWeaponOf(e, next, prev) {
  if (e.kind !== "attack" || !e.hit || e.skill) return null;
  const unit = e.attacker === "player" ? next.player : [...next.allies, ...prev.allies].find((a) => a.id === e.attacker);
  const weapon = unit?.equipment.weapon ?? null;
  return weapon && itemById(weapon).rarity === "epic" ? weapon : null;
}
