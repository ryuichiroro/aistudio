// 装備の特殊効果のうち、攻撃に効くもの（GD 19 章）と、運による会心・回避（GD 54 章）。actions.js の攻撃から呼ぶ。量は data/items.js。
// 乱数は、その効果の確率が 0 より大きいときだけ進む。
import { heroName } from "./hero-name.js";
import { ailHuntRate, healPower, passiveFull } from "./passive-effects.js";
import { comboRate } from "./combo.js";
import { COMBAT, EQUIP_SLOTS, GEAR_RULES, LUCK } from "../data/rules.js";
import { CLASS_RULES, classById } from "../data/classes.js";
import { itemById } from "../data/items.js";
import { heroKitRate } from "./hero-kit.js";
import { galeRate } from "./hero-swap.js";
import { synergyRate } from "./hero-synergy.js";
import { toughRate } from "./midboss-styles2.js";
import { talentAmount, talentRate } from "./talents.js";
import { BURN } from "../data/burn.js";
import { SKILL_RULES } from "../data/skills.js";
import { MESSAGES } from "../data/messages.js";
import { centerOf } from "./body.js";
import { passiveAmount, specialAmount, unitPower } from "./effective.js";
import { isStrongFoe, monsterStats } from "./monster.js";
import { unitName } from "./unit-name.js";
import { pushEvent, pushLog } from "./log.js";
import { addAilment, burnStage } from "./skills.js";
import { formationAttackRate } from "./formation-talents.js";
import { legendHitRate } from "./legend-talents.js";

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
 * 狩人の鉈・王討ちの剣: 攻撃のダメージに掛ける倍率（相手が普通の敵か、中ボス・ボス・ぬしか。着けていなければ 1）。
 * 背水の刀（HP が半分以下）と一番槍の羽根飾り（相手の HP が満タン）も掛ける。
 * @param {Equipment} equipment
 * @param {Monster} target
 * @param {number} [hpRate] 攻める側の HP の割合
 * @returns {number}
 */
export function strikeRate(equipment, target, hpRate = 1) {
  const strong = isStrongFoe(target) || target.nushi === true;
  const desperate = hpRate <= GEAR_RULES.lowHp ? specialAmount(equipment, "desperate") || 1 : 1;
  const first = target.hp >= monsterStats(target).hp ? specialAmount(equipment, "firstStrike") || 1 : 1;
  return (specialAmount(equipment, strong ? "slayer" : "hunter") || 1) * desperate * first;
}

/**
 * 受ける側の装備で、敵の通常の攻撃のダメージに掛ける倍率（綿雲の羽織は HP が満タン、不動の胴丸は半分以下のとき）。
 * @param {Equipment} equipment
 * @param {number} hpRate 受ける側の HP の割合
 * @returns {number}
 */
export function guardRate(equipment, hpRate) {
  return (1 - (hpRate >= 1 ? specialAmount(equipment, "shell") : 0)) * (1 - (hpRate <= GEAR_RULES.lowHp ? specialAmount(equipment, "resolve") : 0));
}

/**
 * 装備の効果で相手に眠り・足止めを付ける（special の確率で。相手がまだ倒れていなければ）。中ボス・大ボスには短い。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Equipment} equipment
 * @param {"sleepHit" | "bindHit" | "bindBack"} special
 * @param {Monster} target
 */
export function inflict(draft, rng, equipment, special, target) {
  const item = specialItem(equipment, special);
  if (!item || !draft.monsters.includes(target) || !rng.chance(item.amount)) return;
  const ail = special === "sleepHit" ? "sleep" : "bind";
  target.ail[ail] = Math.max(target.ail[ail], (isStrongFoe(target) ? item.strongTurns : undefined) ?? item.turns ?? 1);
  pushEvent(draft, { kind: "effect", at: centerOf(target), effect: ail });
  pushLog(draft, MESSAGES.skillAil(unitName(draft, target), MESSAGES.ailText[ail]));
}

/**
 * スキルを使ったあとのクールタイム（時縮めの指輪・パッシブの集中・仲間のクラスで短くなる。最低 CLASS_RULES.minCooldown。GD 157 章）。敵は装備を持たない。
 * @param {object} unit
 * @param {number} cooldown
 * @param {boolean} [steady] 縮まないスキルか
 * @param {string} [kind] スキルの種類（クラスの短縮が攻撃・補助のどちらに効くかを決める）
 * @returns {number}
 */
export function cooldownOf(unit, cooldown, steady = false, kind = "") {
  if (steady) return cooldown;
  const gear = "equipment" in unit ? specialAmount(/** @type {Equipment} */ (unit.equipment), "haste") + passiveAmount(unit, "haste") : 0;
  const role = classById(/** @type {{ role?: string }} */ (unit).role);
  const byClass = !role ? 0 : CLASS_RULES.attackKinds.includes(kind) ? role.cut.attack : CLASS_RULES.supportKinds.includes(kind) ? role.cut.support : 0;
  const cut = gear + byClass;
  return cut > 0 ? Math.min(cooldown, Math.max(CLASS_RULES.minCooldown, cooldown - cut)) : cooldown;
}

/**
 * 会心と回避に効く運: 能力値の運を、上限（幸運のパッシブで上がる）で止めた値。負にもなる（GD 170 章）。
 * @param {GameState} state
 * @param {PartyUnit | Monster} unit
 * @returns {number}
 */
export function activeLuck(state, unit) {
  const stacks = "passives" in unit ? (unit.passives ?? []).filter((id) => id === "fortune").length : 0;
  return Math.min(LUCK.capMax, LUCK.cap + LUCK.capUp * stacks, unitPower(state, unit).luk);
}

/**
 * 攻撃の会心率: 自分の運（上限つき）＋ 装備 ＋ 3 個そろえた腕力（主人公だけ。GD 265 章）＋ 相手のかすみ（主人公と仲間だけ。GD 264 章）。敵はぬしだけが会心を出す。
 * @param {GameState} state
 * @param {PartyUnit | Monster} unit 攻撃する者
 * @param {{ ail: import("./skills.js").Ailments }} [target] 主人公か仲間が打つ敵（ステータスに出すときは省く）
 * @returns {number} 0〜1
 */
export function critChance(state, unit, target) {
  const inParty = "equipment" in unit;
  if (!inParty && !unit.nushi) return 0;
  const haze = inParty && (target?.ail.haze ?? 0) > 0 ? SKILL_RULES.hazeCrit : 0;
  return Math.max(0, Math.min(LUCK.critMax, activeLuck(state, unit) * LUCK.crit + (inParty ? specialAmount(unit.equipment, "crit") : 0) + (unit === state.player ? passiveFull(unit, "atk") : 0) + haze)); // 運が負なら、ほかの会心率も減る（GD 151 章）
}

/**
 * 回避率: 守る側と攻める側の運（上限つき）の差（0 より下がらない）＋ 装備 ＋ 特性の風読み（GD 183 章）。眠っている者は運と風読みではかわせない。
 * @param {GameState} state
 * @param {PartyUnit | Monster} unit 守る側
 * @param {PartyUnit | Monster} [attacker] 攻撃する者（省けば運 0 の相手として数える）
 * @returns {number} 0〜LUCK.evadeMax
 */
export function evadeChance(state, unit, attacker) {
  const asleep = unit.ail.sleep > 0 || ("sleep" in unit && (unit.sleep > 0 || unit.dormant === true));
  const luck = asleep ? 0 : Math.max(0, activeLuck(state, unit) - (attacker ? activeLuck(state, attacker) : 0));
  return Math.min(LUCK.evadeMax, luck * LUCK.evade + ("equipment" in unit ? specialAmount(unit.equipment, "evade") : 0) + (asleep ? 0 : talentRate(unit, "windread")));
}

/**
 * 通常の攻撃の命中率: 基本 ＋ 運（上限つき）。相手の回避は別に判定する（rollEvade）。
 * @param {GameState} state
 * @param {PartyUnit | Monster} unit 攻撃する者
 * @returns {number} 0〜1
 */
export function hitChance(state, unit) {
  const base = COMBAT.hitRate + Math.min(LUCK.hitMax, unitPower(state, unit).luk * LUCK.hit) - (unit.ail.haze ? SKILL_RULES.hazeHit : 0); // かすみ（GD 83 章）
  return legendHitRate(state, unit, base);
}

/**
 * 会心: critChance の確率でダメージ 2 倍（ログを出す）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {PartyUnit | Monster} unit 攻撃した者
 * @param {number} damage
 * @param {string} name 攻撃した者の名前
 * @param {{ critical: boolean }} [result] 今回の判定結果を攻撃イベントに渡すための出力先
 * @param {Monster} [target] 主人公か仲間が打った敵
 * @returns {number} 最終のダメージ
 */
export function rollCritical(draft, rng, unit, damage, name, result, target) {
  const chance = critChance(draft, unit, target);
  const critical = chance > 0 && rng.chance(chance);
  if (result) result.critical = critical;
  if (!critical) return damage;
  pushLog(draft, MESSAGES.critical(name));
  return damage * 2;
}

/**
 * 当てたあと: 吸収（与えたダメージの割合を回復）と、毒・眠り・足止め（確率。相手がまだ倒れていなければ）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {PartyUnit} unit 攻撃した者
 * @param {number} maxHp unit の最大 HP
 * @param {string} name unit の名前
 * @param {Monster} target
 * @param {number} damage
 */
export function afterStrike(draft, rng, unit, maxHp, name, target, damage) {
  const drain = specialAmount(unit.equipment, "drain") + talentAmount(unit, "leech"); // 特性の夜の渇き（GD 86 章）
  if (drain > 0 && unit.hp > 0) {
    const amount = Math.min(maxHp - unit.hp, Math.max(1, healPower(draft.player, damage * drain, unit, false)));
    if (amount > 0) {
      unit.hp += amount;
      pushLog(draft, MESSAGES.drained(name, amount));
      pushEvent(draft, { kind: "heal", unit: unit === draft.player ? "player" : /** @type {import("./monster.js").Ally} */ (unit).id, amount });
    }
  }
  const poison = specialItem(unit.equipment, "poisonHit");
  if (poison && draft.monsters.includes(target) && rng.chance(poison.amount)) {
    addAilment(target, "poison", poison.turns ?? 1, poison.id);
    pushEvent(draft, { kind: "effect", at: centerOf(target), effect: "poison" });
  }
  inflict(draft, rng, unit.equipment, "sleepHit", target);
  inflict(draft, rng, unit.equipment, "bindHit", target);
}

/**
 * 回避: evadeChance の確率で、通常の攻撃か敵のスキルをかわす。
 * @param {GameState} state
 * @param {Rng} rng
 * @param {PartyUnit | Monster} unit 守る側
 * @param {PartyUnit | Monster} [attacker] 攻撃した者
 * @returns {boolean} かわしたか
 */
export function rollEvade(state, rng, unit, attacker) {
  const chance = evadeChance(state, unit, attacker);
  return chance > 0 && rng.chance(chance);
}

/**
 * 通常の攻撃を受けたときの反撃のダメージ: 受けたダメージ × 割合（最低 1）＋ 自分の防御 × 割合（報いの鋼鎧。GD 171 章）。着けていなければ 0。
 * @param {Equipment} equipment
 * @param {number} damage 受けたダメージ
 * @param {number} def 受けた者の防御（能力アップ込み）
 * @returns {number}
 */
export function thornsDamage(equipment, damage, def) {
  const rate = specialAmount(equipment, "thorns");
  if (damage <= 0) return 0;
  return (rate > 0 ? Math.max(1, Math.floor(damage * rate)) : 0) + Math.floor(def * specialAmount(equipment, "retaliate"));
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
 * 状態異常を防いでいるか: 防ぐ装備を着けているか、清めの風の守り（ward。GD 264 章）が残っている。
 * @param {object} unit 駒（敵は装備を持たない）
 * @returns {boolean}
 */
export function wardsAilments(unit) {
  return "equipment" in unit && (specialAmount(/** @type {Equipment} */ (unit.equipment), "ailWard") > 0 || (/** @type {{ ward?: number }} */ (unit).ward ?? 0) > 0);
}

/**
 * 魅了が効かない相手か（中ボス・大ボス・ぬし。GD 83 章）。
 * @param {object} unit
 * @returns {boolean}
 */
export function resistsEnchant(unit) {
  return "species" in unit && !("equipment" in unit) && (isStrongFoe(/** @type {Monster} */ (unit)) || /** @type {Monster} */ (unit).nushi === true);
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

/** 炎上の敵が、主人公と仲間の攻撃と技から受けるダメージの倍率（GD 262 章） @param {Monster} target @returns {number} */
const burnRate = (target) => 1 + (BURN.hurt[burnStage(target) - 1] ?? 0);

/** 味方の命中ごとに倍率・会心を一度適用する。
 * @param {GameState} draft @param {Rng} rng @param {PartyUnit} unit @param {Monster} target
 * @param {number} base @param {Readonly<import("../data/skills.js").Skill>} [skill]
 * @param {{ critical: boolean, backers?: number }} [result] 今回の判定結果を攻撃イベントに渡すための出力先
 */
export function partyDamage(draft, rng, unit, target, base, skill, result) {
  const gear = strikeRate(unit.equipment, target, unit.hp / unitPower(draft, unit).hp);
  const rate = comboRate(draft, target, skill) * ailHuntRate(draft, unit, target) * synergyRate(draft, unit, target, skill) * heroKitRate(draft, unit, target, skill, result) * galeRate(unit) * burnRate(target) * toughRate(target, skill)
    * formationAttackRate(draft, unit, target, skill);
  return rollCritical(draft, rng, unit, Math.max(1, Math.floor(base * gear * rate)), "species" in unit ? unitName(draft, unit) : heroName(draft), result, target);
}
