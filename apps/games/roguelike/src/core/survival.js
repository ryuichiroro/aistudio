// 満腹度と自然回復（GD 8・10 章）。1 ターンの終わりに 1 回呼ぶ。仲間は満腹度を持たず常に回復する。
import { REGEN, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { pushLog } from "./log.js";
import { reviveHero } from "./revive.js";
import { allyPower, partySpecial, passiveAmount, playerPower, specialAmount } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 ターン分の満腹度と HP の変化（プレイヤーと仲間）と、奮い立ちの残りターン。draft.turn は進めたあとの値を使う。
 * - turn が decayInterval の倍数なら満腹度 −1（20 と 0 で警告）。誰かが腹持ちの帯を着けていれば decayInterval × 量 の倍数
 * - 癒やしの腕輪を着けた者は regenerate を量の回数だけ行う
 * - 満腹度 0: HP −1（0 なら力尽きる）。回復せず、端数も貯めない
 * - それ以外: regenerate で回復
 * - 仲間は満腹度に関係なく regenerate で回復
 * @param {GameState} draft
 */
export function tickSurvival(draft) {
  for (const a of draft.allies) regenerateTimes(a, allyPower(a).hp, specialAmount(a.equipment, "regen"));
  if (draft.boost && draft.boost.turns > 0) {
    draft.boost = { ...draft.boost, turns: draft.boost.turns - 1 };
    if (draft.boost.turns === 0) { draft.boost = null; pushLog(draft, MESSAGES.boostEnd); }
  }
  const p = draft.player;
  const interval = SATIETY.decayInterval * Math.max(1, partySpecial(draft, "slowHunger"));
  if (draft.turn % interval === 0 && p.satiety > 0) {
    p.satiety -= 1;
    if (SATIETY.warnAt.includes(p.satiety)) pushLog(draft, MESSAGES.hunger(p.satiety));
  }
  if (p.satiety === 0) {
    p.hp = Math.max(0, p.hp - SATIETY.starveDamage);
    if (p.hp === 0 && !reviveHero(draft)) {
      draft.status = "dead";
      pushLog(draft, MESSAGES.starveDown);
    }
    return;
  }
  regenerateTimes(p, playerPower(draft).hp, specialAmount(p.equipment, "regen"), 1 + passiveAmount(p, "regen"));
}

/**
 * regenerate を times 回（0 なら 1 回）。
 * @param {{ hp: number, regen: number }} unit
 * @param {number} maxHp
 * @param {number} times
 * @param {number} [rate] 1 回の速さの倍率（パッシブの早い治り）
 */
function regenerateTimes(unit, maxHp, times, rate = 1) {
  for (let i = 0; i < Math.max(1, times); i++) regenerate(unit, maxHp, rate);
}

/**
 * 自然回復 1 ターン分: 端数 regen に最大 HP を足し、fullTurns たまるごとに HP +1（最大 HP で止め、満タンなら端数を捨てる）。
 * 最大 HP によらず約 fullTurns ターンで 0 から全回復する。unit を書き換える。
 * @param {{ hp: number, regen: number }} unit
 * @param {number} maxHp
 * @param {number} [rate] 速さの倍率
 */
export function regenerate(unit, maxHp, rate = 1) {
  if (unit.hp >= maxHp) { unit.regen = 0; return; }
  unit.regen += Math.floor(maxHp * rate);
  const gain = Math.floor(unit.regen / REGEN.fullTurns);
  unit.regen -= gain * REGEN.fullTurns;
  unit.hp = Math.min(maxHp, unit.hp + gain);
  if (unit.hp === maxHp) unit.regen = 0;
}
