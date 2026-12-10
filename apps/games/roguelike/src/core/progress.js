// 経験値とレベル（GD 5 章）、スコア（GD 11 章）。
import { LEVEL, SCORE } from "../data/rules.js";
import { MESSAGES } from "../data/messages.js";
import { playerStats } from "./stats.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * Lv level から次の Lv に上がるのに必要な累計経験値: floor(8 × L²)。
 * @param {number} level
 * @returns {number}
 */
export function expForNext(level) {
  return Math.floor(LEVEL.expFactor * level * level);
}

/**
 * プレイヤーが経験値を得る。必要なだけレベルを上げ、増えた最大 HP の分だけ回復する（最大 Lv で止まる）。
 * @param {GameState} draft
 * @param {number} amount
 */
export function gainExp(draft, amount) {
  const p = draft.player;
  p.exp += amount;
  while (p.level < LEVEL.maxLevel && p.exp >= expForNext(p.level)) {
    const before = playerStats(p.level).hp;
    p.level += 1;
    p.hp += playerStats(p.level).hp - before;
    pushLog(draft, MESSAGES.levelUp(p.level));
  }
}

/**
 * スコア = 到達階 × 100 + 倒した数 × 5 + クリアなら 500。
 * @param {Pick<GameState, "floor" | "kills" | "status">} state
 * @returns {number}
 */
export function scoreOf(state) {
  return state.floor * SCORE.perFloor + state.kills * SCORE.perKill + (state.status === "cleared" ? SCORE.clearBonus : 0);
}
