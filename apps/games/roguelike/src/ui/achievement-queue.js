// 達成バナーの順番と残り時間（GD 197 章）。DOM を使わない純粋な計算で、ゲームの state は変えない。
import { currentChoice } from "../core/choices.js";
import { riseCells } from "../core/midboss-burrow.js";

/**
 * queue は待っている実績の id、active は出している 1 件と残り時間（ミリ秒）。
 * @typedef {{ queue: readonly string[], active: { id: string, left: number } | null }} CheerState
 */

/** 何も出していない状態 @type {Readonly<CheerState>} */
export const NO_CHEER = Object.freeze({ queue: Object.freeze([]), active: null });

/**
 * 新しい達成を後ろに並べる。待っているもの・出しているものと同じ id は足さない。
 * @param {Readonly<CheerState>} s @param {readonly string[]} ids @returns {CheerState}
 */
export function addCheers(s, ids) {
  const queue = [...s.queue];
  for (const id of ids) if (id !== s.active?.id && !queue.includes(id)) queue.push(id);
  return { queue, active: s.active };
}

/**
 * passed ミリ秒進める。blocked（窓・敵の予告など）の間は次を出さず、出している 1 件の残り時間も減らさない。
 * ended（冒険の終わり）なら、残りは「今回獲得した実績」に任せて捨てる。
 * @param {Readonly<CheerState>} s
 * @param {{ blocked: boolean, ended: boolean }} view
 * @param {number} passed
 * @param {number} showMs 1 件を出す長さ
 * @returns {CheerState}
 */
export function stepCheers(s, { blocked, ended }, passed, showMs) {
  if (ended) return NO_CHEER;
  if (blocked) return s;
  if (s.active && s.active.left > passed) return { queue: s.queue, active: { id: s.active.id, left: s.active.left - passed } };
  const [id, ...queue] = s.queue;
  return { queue, active: id === undefined ? null : { id, left: showMs } };
}

/** 出している 1 件を閉じる（次は stepCheers が出す） @param {Readonly<CheerState>} s @returns {CheerState} */
export function closeCheer(s) {
  return { queue: s.queue, active: null };
}

/** 出している 1 件を、あと ms だけ出す（「名乗った」の知らせ。GD 221 章） @param {Readonly<CheerState>} s @param {number} ms @returns {CheerState} */
export function lastCheer(s, ms) {
  return { queue: s.queue, active: s.active && { id: s.active.id, left: ms } };
}

/** 出しているか、待っているバナーがあるか @param {Readonly<CheerState>} s @returns {boolean} */
export const cheerPending = (s) => s.active !== null || s.queue.length > 0;

/**
 * クラスを解放した直後の選択を、達成のバナーが終わるまで待たせるか（GD 220 章）。
 * @param {import("../core/reduce.js").GameState} state @param {boolean} pending バナーが残っているか @returns {boolean}
 */
export function cheerFirst(state, pending) {
  return pending && state.status === "playing" && currentChoice(state) === "allyPick" && state.allyPick?.kind === "class" && state.allyPick.unlock === true;
}

/** 赤く光る予告（溜め・地中からの飛び出し）が出ている敵がいるか。バナーで隠さないために待つ @param {import("../core/reduce.js").GameState} state @returns {boolean} */
export function omenShown(state) {
  return state.monsters.some((m) => Boolean(m.omen) || riseCells(state, m).length > 0);
}
