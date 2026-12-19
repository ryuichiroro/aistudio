// 特性（GD 86 章）: 種族が生まれつき持つ力の量と、その効果。数値は data/talents.js。
import { speciesById } from "../data/monsters.js";
import { MESSAGES } from "../data/messages.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { reviveAlly } from "./revive.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("../data/talents.js").TalentId} TalentId */

/**
 * unit の特性の量（その特性を持たなければ 0。主人公は持たない）。
 * @param {object} unit
 * @param {TalentId} id
 * @returns {number}
 */
export function talentAmount(unit, id) {
  return "species" in unit && speciesById(/** @type {Monster} */ (unit).species).talent === id ? TALENTS[id].amount : 0;
}

/**
 * unit の、大ボスの固有特性の量（その種類を持たなければ 0。GD 183 章）。
 * @param {object} unit
 * @param {import("../data/talents.js").BossTalentKind} kind
 * @param {"amount" | "cut"} [key]
 * @returns {number}
 */
export function talentRate(unit, kind, key = "amount") {
  const id = "species" in unit ? speciesById(/** @type {Monster} */ (unit).species).talent : undefined;
  return id && TALENTS[id].kind === kind ? TALENTS[id][key] ?? 0 : 0;
}

/**
 * 逆鱗: HP が減っている間だけ攻撃を上げた能力値（ほかの駒はそのまま）。
 * @template {{ hp: number, atk: number }} T
 * @param {T} stats hp は最大 HP
 * @param {{ hp: number }} unit
 * @returns {T}
 */
export function withWrath(stats, unit) {
  const rate = talentAmount(unit, "wrath");
  if (rate === 0 || unit.hp <= 0 || unit.hp > stats.hp * (TALENTS.wrath.below ?? 0)) return stats; // HP 0 は、まだ仲間になっていない者のカード
  return { ...stats, atk: Math.floor(stats.atk * rate) };
}

/**
 * 暁のよみがえり: HP が 0 になった unit を、まだなら 1 度だけ立ち上がらせる。状態異常も消える。
 * @param {GameState} draft
 * @param {Monster} unit 敵か仲間
 * @param {number} maxHp
 * @param {string} name
 * @returns {boolean} 立ち上がったか
 */
export function riseAgain(draft, unit, maxHp, name) {
  const rate = talentAmount(unit, "rebirth");
  if (rate === 0 || unit.reborn) return false;
  unit.reborn = true;
  const ally = draft.allies.find((a) => a === unit);
  if (ally) reviveAlly(draft, ally, rate);
  else unit.hp = Math.max(1, Math.floor(maxHp * rate));
  unit.ail = { sleep: 0, poison: 0, bind: 0 };
  pushLog(draft, TALENT_TEXT.rebirth(name));
  pushEvent(draft, { kind: "effect", at: { x: unit.x, y: unit.y }, effect: "boost" });
  pushEvent(draft, { kind: "heal", unit: unit.id, amount: unit.hp });
  return true;
}

/**
 * 敵の特性「夜の渇き」: 与えたダメージの一部だけ HP を回復する（仲間の分は gear-effects.js の afterStrike）。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {number} damage 与えたダメージ
 * @param {number} maxHp
 * @param {string} name
 */
export function leech(draft, m, damage, maxHp, name) {
  const rate = talentAmount(m, "leech");
  const amount = rate > 0 ? Math.min(maxHp - m.hp, Math.max(1, Math.floor(damage * rate))) : 0;
  if (amount <= 0) return;
  m.hp += amount;
  pushLog(draft, MESSAGES.drained(name, amount));
  pushEvent(draft, { kind: "heal", unit: m.id, amount });
}
