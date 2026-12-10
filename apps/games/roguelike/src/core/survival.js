// 満腹度と自然回復（GD 8・10 章）。1 ターンの終わりに 1 回呼ぶ。仲間は満腹度を持たず常に回復する。
import { REGEN, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { playerStats } from "./stats.js";
import { monsterStats } from "./monster.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 ターン分の満腹度と HP の変化（プレイヤーと仲間）。draft.turn は進めたあとの値を使う。
 * - turn が decayInterval の倍数なら満腹度 −1（20 と 0 で警告）
 * - 満腹度 0: HP −1（0 なら力尽きる）。回復せず、端数も貯めない
 * - それ以外: regenerate で回復
 * - 仲間は満腹度に関係なく regenerate で回復
 * @param {GameState} draft
 */
export function tickSurvival(draft) {
  for (const a of draft.allies) regenerate(a, monsterStats(a).hp);
  const p = draft.player;
  if (draft.turn % SATIETY.decayInterval === 0 && p.satiety > 0) {
    p.satiety -= 1;
    if (SATIETY.warnAt.includes(p.satiety)) pushLog(draft, MESSAGES.hunger(p.satiety));
  }
  if (p.satiety === 0) {
    p.hp = Math.max(0, p.hp - SATIETY.starveDamage);
    if (p.hp === 0) {
      draft.status = "dead";
      pushLog(draft, MESSAGES.starveDown);
    }
    return;
  }
  regenerate(p, playerStats(p.level).hp);
}

/**
 * 自然回復 1 ターン分: 端数 regen に最大 HP を足し、fullTurns たまるごとに HP +1（最大 HP で止め、満タンなら端数を捨てる）。
 * 最大 HP によらず約 fullTurns ターンで 0 から全回復する。unit を書き換える。
 * @param {{ hp: number, regen: number }} unit
 * @param {number} maxHp
 */
export function regenerate(unit, maxHp) {
  if (unit.hp >= maxHp) { unit.regen = 0; return; }
  unit.regen += maxHp;
  const gain = Math.floor(unit.regen / REGEN.fullTurns);
  unit.regen -= gain * REGEN.fullTurns;
  unit.hp = Math.min(maxHp, unit.hp + gain);
  if (unit.hp === maxHp) unit.regen = 0;
}
