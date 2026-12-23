// 空腹の段階と、50% を切ったときの案内（GD 236 章）。どちらも state には残さず、満腹度から毎回決める。
import { HUNGER_PERCENT, HUNGER_STAGE } from "../data/hunger-mind.js";
import { itemById } from "../data/items.js";
import { SATIETY } from "../data/rules.js";
import { currentChoice } from "./choices.js";
import { visibleEnemies } from "./walk.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/** 満腹度が最大の percent % より少ないか（ちょうどは false） @param {number} satiety @param {number} max @param {number} percent */
const below = (satiety, max, percent) => satiety * 100 < max * percent;

/**
 * 空腹の段階（HUNGER_STAGE の番号）。10% 未満で「きざし」、5% 未満で「誘惑」、0 で「限界」。
 * @param {number} satiety
 * @param {number} max 満腹度の最大
 * @returns {number}
 */
export function hungerStage(satiety, max) {
  if (satiety <= 0) return HUNGER_STAGE.limit;
  if (below(satiety, max, HUNGER_PERCENT.tempt)) return HUNGER_STAGE.tempt;
  return below(satiety, max, HUNGER_PERCENT.sign) ? HUNGER_STAGE.sign : HUNGER_STAGE.calm;
}

/**
 * 盤面が落ち着いているか: 冒険中で、返事を待つ選択がなく、敵が見えていない。
 * @param {GameState} state
 * @returns {boolean}
 */
export function isQuiet(state) {
  return state.status === "playing" && !state.bossOffer && currentChoice(state) === null && visibleEnemies(state).length === 0;
}

/**
 * 満腹度の案内を、今出してよいか（50% を切っていて、落ち着いている）。1 回だけにするのは呼ぶ側。
 * @param {GameState} state
 * @param {number} [max]
 * @returns {boolean}
 */
export function hungerGuideDue(state, max = SATIETY.max) {
  return below(state.player.satiety, max, HUNGER_PERCENT.guide) && isQuiet(state);
}

/**
 * 持っている食べ物を 1 つ。食べ物がなければ、満腹度も戻る軽食。どちらもなければ null。
 * @param {GameState} state
 * @returns {{ name: string, amount: number } | null}
 */
export function heldFood(state) {
  const items = state.inventory.map(itemById);
  const food = items.find((i) => i.effect === "food") ?? items.find((i) => i.effect === "snack");
  return food ? { name: food.name, amount: food.amount } : null;
}
