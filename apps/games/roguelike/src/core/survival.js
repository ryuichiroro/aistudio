// 満腹度と自然回復（GD 8 章）。1 ターンの終わりに 1 回呼ぶ。
import { REGEN, SATIETY } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { playerStats } from "./stats.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 ターン分の満腹度と HP の変化。draft.turn は進めたあとの値を使う。
 * - turn が decayInterval の倍数なら満腹度 −1（20 と 0 で警告）
 * - 満腹度 0: HP −1（0 なら力尽きる）。回復せず、端数も貯めない
 * - それ以外: 端数 regen に最大 HP を足し、fullTurns ごとに HP +1（最大 HP で止め、満タンなら端数を捨てる）
 * @param {GameState} draft
 */
export function tickSurvival(draft) {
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
  const maxHp = playerStats(p.level).hp;
  if (p.hp >= maxHp) { p.regen = 0; return; }
  p.regen += maxHp;
  const gain = Math.floor(p.regen / REGEN.fullTurns);
  p.regen -= gain * REGEN.fullTurns;
  p.hp = Math.min(maxHp, p.hp + gain);
  if (p.hp === maxHp) p.regen = 0;
}
