// 命中とダメージ（GD 7 章）。
import { COMBAT } from "../data/rules.js";

/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * ダメージ = max(1, round((攻撃 × 1.3 − 防御) × 乱数[0.875, 1.125)))。rng は 1 回進む。
 * @param {Rng} rng
 * @param {number} atk
 * @param {number} def
 * @returns {number}
 */
export function rollDamage(rng, atk, def) {
  const variance = COMBAT.varianceMin + rng.float() * (COMBAT.varianceMax - COMBAT.varianceMin);
  return Math.max(COMBAT.minDamage, Math.round((atk * COMBAT.atkScale - def) * variance));
}

/**
 * 1 回の攻撃。命中判定（95%）のあと、当たればダメージを決める。外れたら damage は 0。
 * @param {Rng} rng
 * @param {number} atk
 * @param {number} def
 * @returns {{ hit: boolean, damage: number }}
 */
export function rollAttack(rng, atk, def) {
  if (!rng.chance(COMBAT.hitRate)) return { hit: false, damage: 0 };
  return { hit: true, damage: rollDamage(rng, atk, def) };
}
