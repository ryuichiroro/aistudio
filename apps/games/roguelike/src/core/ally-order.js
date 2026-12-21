import { ALLY_ORDER_ID } from "../data/achievements.js";
import { currentChoice } from "./choices.js";
import { visibleEnemies } from "./walk.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {"locked" | "enemy" | "alone" | "ready"} AllyOrderStatus */

/** 順番変更ボタンの状態。出発の編成では state を渡さない。
 * @param {readonly string[]} done 達成済みの実績の id
 * @param {number} count 並べ替える仲間の数
 * @param {GameState} [state] 冒険中の状態
 * @returns {AllyOrderStatus}
 */
export function allyOrderStatus(done, count, state) {
  if (!done.includes(ALLY_ORDER_ID)) return "locked";
  if (state && visibleEnemies(state).length > 0) return "enemy";
  return count >= 2 ? "ready" : "alone";
}

/** 2 つの位置を入れ替える。位置が見つからないときや同じときはそのまま。
 * @template T @param {T[]} party @param {number} from @param {number} to @returns {T[]}
 */
export function swapOrder(party, from, to) {
  if (from < 0 || to < 0 || from === to) return party;
  const next = [...party];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** ターンを使わずに同行者2人の順番を入れ替える。冒険中は敵の視界と保留中の選択を確認する。
 * @param {GameState} state @param {readonly string[]} done @param {number} id @param {number} target @returns {GameState}
 */
export function reorderAllies(state, done, id, target) {
  if (state.status !== "playing" || currentChoice(state) || allyOrderStatus(done, state.allies.length, state) !== "ready") return state;
  const from = state.allies.findIndex((a) => a.id === id);
  const to = state.allies.findIndex((a) => a.id === target);
  const allies = swapOrder(state.allies, from, to);
  return allies === state.allies ? state : { ...state, allies, events: [] };
}
