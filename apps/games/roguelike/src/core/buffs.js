// 能力アップ・ダウンの重ねがけ（GD 63 章）。かけた 1 回ずつを parts に残し、残りターンも別々に数える。
// 上がる分は足し算、下がる分は掛け算。buff・boost の atk・def・rate・turns は、いつも重ねた結果（turns はいちばん長い残り）。
import { BUFF_STACK } from "../data/rules.js";

/** @typedef {import("./skills.js").Buff} Buff */
/** 奮い立ち（自分と仲間の攻撃）。parts は 2 つ以上重なっているときだけ @typedef {{ turns: number, rate: number, parts?: { turns: number, rate: number }[] }} Boost */

/**
 * 倍率を重ねる: 上がる分（1 を超えた分）は足し、max まで。下がるもの（1 未満）は掛け、min まで。最後に両方を掛ける。
 * @param {readonly number[]} rates
 * @param {number} [max]
 * @returns {number}
 */
export function stackRates(rates, max = BUFF_STACK.max) {
  const up = Math.min(max, rates.reduce((sum, r) => sum + Math.max(0, r - 1), 1));
  const down = Math.max(BUFF_STACK.min, rates.reduce((product, r) => product * Math.min(1, r), 1));
  return Math.round(up * down * 1000) / 1000;
}

/** かかっている能力アップ・ダウンを 1 回ずつ @param {Buff | null | undefined} buff @returns {readonly Buff[]} */
export function buffParts(buff) {
  return buff ? buff.parts ?? [buff] : [];
}

/** かかっている奮い立ちを 1 回ずつ @param {Boost | null | undefined} boost @returns {readonly { turns: number, rate: number }[]} */
export function boostParts(boost) {
  return boost ? boost.parts ?? [boost] : [];
}

/** @param {readonly Buff[]} parts @returns {Buff | null} 重ねた結果 */
function totalBuff(parts) {
  if (parts.length <= 1) return parts[0] ?? null;
  return { atk: stackRates(parts.map((p) => p.atk)), def: stackRates(parts.map((p) => p.def)), turns: Math.max(...parts.map((p) => p.turns)), parts: [...parts] };
}

/** @param {readonly { turns: number, rate: number }[]} parts @returns {Boost | null} 重ねた結果 */
function totalBoost(parts) {
  if (parts.length <= 1) return parts[0] ?? null;
  return { rate: stackRates(parts.map((p) => p.rate), BUFF_STACK.boostMax), turns: Math.max(...parts.map((p) => p.turns)), parts: [...parts] };
}

/** 能力アップ・ダウンを重ねる（前のものは消えない） @param {{ buff: Buff | null }} unit 書き換える @param {Buff} buff */
export function addBuff(unit, buff) {
  unit.buff = totalBuff([...buffParts(unit.buff), buff]);
}

/** 奮い立ちを重ねる @param {Boost | null} boost @param {{ turns: number, rate: number }} more @returns {Boost | null} */
export function addBoost(boost, more) {
  return totalBoost([...boostParts(boost), more]);
}

/** 1 ターン過ぎたあと（切れたものは除く。すべて切れたら null） @param {Buff | null} buff @returns {Buff | null} */
export function tickBuff(buff) {
  return totalBuff(buffParts(buff).filter((p) => p.turns > 1).map((p) => ({ ...p, turns: p.turns - 1 })));
}

/** 1 ターン過ぎたあと（切れたものは除く。すべて切れたら null） @param {Boost | null} boost @returns {Boost | null} */
export function tickBoost(boost) {
  return totalBoost(boostParts(boost).filter((p) => p.turns > 1).map((p) => ({ ...p, turns: p.turns - 1 })));
}

/**
 * skill の能力アップに、unit のまだ上がっていない能力があるか（仲間と敵の AI は、同じ能力の重ねがけはしない）。
 * @param {{ buff: Buff | null }} unit
 * @param {{ buff?: { atk: number, def: number } }} skill
 * @returns {boolean}
 */
export function wantsBuff(unit, skill) {
  return /** @type {const} */ (["atk", "def"]).some((k) => (skill.buff?.[k] ?? 1) > 1 && !buffParts(unit.buff).some((p) => p[k] > 1));
}
