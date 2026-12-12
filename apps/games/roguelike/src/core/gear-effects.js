// 装備の特殊効果のうち、通常の攻撃に効くもの（GD 19 章）。actions.js の攻撃から呼ぶ。量は data/items.js。
// 乱数は、その特殊効果の装備を着けているときだけ進む（着けていなければ今までと同じ結果）。
import { EQUIP_SLOTS } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { MESSAGES } from "../data/messages.js";
import { centerOf } from "./body.js";
import { passiveAmount, specialAmount } from "./effective.js";
import { isStrongFoe } from "./monster.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("./equipment.js").Equipment} Equipment */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./reduce.js").Player | import("./monster.js").Ally} PartyUnit */

/**
 * 攻める側の装備で、相手の防御に掛ける倍率（防御を無視する割合を引いたもの）。
 * @param {Equipment} equipment
 * @returns {number}
 */
export function defFactor(equipment) {
  return 1 - specialAmount(equipment, "armorBreak");
}

/**
 * 狩人の鉈・王討ちの剣: 通常の攻撃のダメージに掛ける倍率（相手が普通の敵か、中ボス・ボス・ぬしか。着けていなければ 1）。
 * @param {Equipment} equipment
 * @param {Monster} target
 * @returns {number}
 */
export function strikeRate(equipment, target) {
  const strong = isStrongFoe(target) || target.nushi === true;
  return specialAmount(equipment, strong ? "slayer" : "hunter") || 1;
}

/**
 * スキルを使ったあとのクールタイム（時縮めの指輪とパッシブの集中で短くなる。最低 1）。敵は装備を持たない。
 * @param {object} unit
 * @param {number} cooldown
 * @returns {number}
 */
export function cooldownOf(unit, cooldown) {
  const cut = "equipment" in unit ? specialAmount(/** @type {Equipment} */ (unit.equipment), "haste") + passiveAmount(unit, "haste") : 0;
  return cut > 0 ? Math.min(cooldown, Math.max(1, cooldown - cut)) : cooldown;
}

/**
 * 会心: 着けているか、主人公のパッシブがあれば、確率でダメージ 2 倍（ログを出す）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {PartyUnit} unit 攻撃した者
 * @param {number} damage
 * @param {string} name 攻撃した者の名前
 * @returns {number} 最終のダメージ
 */
export function rollCritical(draft, rng, unit, damage, name) {
  const chance = specialAmount(unit.equipment, "crit") + passiveAmount(unit, "crit");
  if (chance <= 0 || !rng.chance(chance)) return damage;
  pushLog(draft, MESSAGES.critical(name));
  return damage * 2;
}

/**
 * 当てたあと: 吸収（与えたダメージの割合を回復）と、毒（確率。相手がまだ倒れていなければ）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {PartyUnit} unit 攻撃した者
 * @param {number} maxHp unit の最大 HP
 * @param {string} name unit の名前
 * @param {Monster} target
 * @param {number} damage
 */
export function afterStrike(draft, rng, unit, maxHp, name, target, damage) {
  const drain = specialAmount(unit.equipment, "drain");
  if (drain > 0 && unit.hp > 0) {
    const amount = Math.min(maxHp - unit.hp, Math.max(1, Math.floor(damage * drain)));
    if (amount > 0) {
      unit.hp += amount;
      pushLog(draft, MESSAGES.drained(name, amount));
      pushEvent(draft, { kind: "heal", unit: unit === draft.player ? "player" : /** @type {import("./monster.js").Ally} */ (unit).id, amount });
    }
  }
  const poison = specialItem(unit.equipment, "poisonHit");
  if (poison && draft.monsters.includes(target) && rng.chance(poison.amount)) {
    target.ail.poison = Math.max(target.ail.poison, poison.turns ?? 1);
    pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "poison" });
  }
}

/**
 * 回避: 守る側が着けているか、主人公のパッシブがあれば、確率で敵の通常の攻撃をかわす。
 * @param {Rng} rng
 * @param {PartyUnit} unit 守る側
 * @returns {boolean} かわしたか
 */
export function rollEvade(rng, unit) {
  const chance = specialAmount(unit.equipment, "evade") + passiveAmount(unit, "evade");
  return chance > 0 && rng.chance(chance);
}

/**
 * 反撃のダメージ（受けたダメージ × 割合、最低 1）。着けていなければ 0。
 * @param {Equipment} equipment
 * @param {number} damage 受けたダメージ
 * @returns {number}
 */
export function thornsDamage(equipment, damage) {
  const rate = specialAmount(equipment, "thorns");
  return rate > 0 && damage > 0 ? Math.max(1, Math.floor(damage * rate)) : 0;
}

/**
 * 耐える: 倒れるほどの一撃でも、HP が最大の割合以上あれば HP 1 で残るか。
 * @param {Equipment} equipment
 * @param {number} hp 受ける前の HP
 * @param {number} maxHp
 * @param {number} damage
 * @returns {boolean}
 */
export function endures(equipment, hp, maxHp, damage) {
  const rate = specialAmount(equipment, "endure");
  return rate > 0 && damage >= hp && hp > 1 && hp >= maxHp * rate;
}

/**
 * 状態異常を防ぐ装備を着けているか。
 * @param {object} unit 駒（敵は装備を持たない）
 * @returns {boolean}
 */
export function wardsAilments(unit) {
  return "equipment" in unit && specialAmount(/** @type {Equipment} */ (unit.equipment), "ailWard") > 0;
}

/**
 * 得る経験値の倍率（着けていなければ 1）。
 * @param {Equipment} equipment
 * @returns {number}
 */
export function expRate(equipment) {
  return Math.max(1, specialAmount(equipment, "expUp"));
}

/**
 * special の特殊効果を持つ、着けている装備（なければ null）。
 * @param {Equipment} equipment
 * @param {import("../data/items.js").Special} special
 * @returns {Readonly<import("../data/items.js").ItemKind> | null}
 */
function specialItem(equipment, special) {
  for (const slot of EQUIP_SLOTS) {
    const kind = equipment[slot];
    if (kind && itemById(kind).special === special) return itemById(kind);
  }
  return null;
}
