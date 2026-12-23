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

/** 並べたい順の id どおりに並べ替える。過不足や重複があるときと、今と同じ並びのときはそのまま。
 * @template T @param {T[]} party @param {readonly number[]} ids 全員の id @param {(member: T) => number} idOf @returns {T[]}
 */
export function orderBy(party, ids, idOf) {
  if (ids.length !== party.length || new Set(ids).size !== ids.length) return party;
  const next = ids.flatMap((id) => party.find((member) => idOf(member) === id) ?? []);
  return next.length !== party.length || next.every((member, i) => member === party[i]) ? party : next;
}

/** ターンを使わずに、仲間を ids の順に並べ替える。冒険中は敵の視界と保留中の選択を確認する。
 * @param {GameState} state @param {readonly string[]} done 達成済みの実績の id @param {readonly number[]} ids 並べたい順の、全員の id @returns {GameState}
 */
export function reorderAllies(state, done, ids) {
  if (state.status !== "playing" || currentChoice(state) || allyOrderStatus(done, state.allies.length, state) !== "ready") return state;
  const allies = orderBy(state.allies, ids, (a) => a.id);
  return allies === state.allies ? state : { ...state, allies, events: [] };
}
