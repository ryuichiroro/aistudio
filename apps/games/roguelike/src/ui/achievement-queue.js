// 達成バナーの順番と、閉じる・待つ・名乗るの流れ（GD 197 章）。DOM を使わず、ゲームの state は変えない。
import { currentChoice } from "../core/choices.js";
import { riseCells } from "../core/midboss-burrow.js";

/**
 * queue は待っている実績の id、active は出している 1 件。left は「名乗った」を見せる残り時間（ミリ秒）で、null なら閉じるまで出したまま。
 * @typedef {{ queue: readonly string[], active: { id: string, left: number | null } | null }} CheerState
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
 * passed ミリ秒進める。何も出していなければ次を出す。出している 1 件は時間では消えない（「名乗った」だけは残り時間で次へ進む）。
 * blocked（窓・敵の予告など）の間は何も変えない。
 * ended（冒険の終わり）なら、残りは「今回獲得した実績」に任せて捨てる。
 * @param {Readonly<CheerState>} s
 * @param {{ blocked: boolean, ended: boolean }} view
 * @param {number} passed
 * @returns {CheerState}
 */
export function stepCheers(s, { blocked, ended }, passed) {
  if (ended) return NO_CHEER;
  if (blocked) return s;
  if (!s.active) return closeCheer(s);
  if (s.active.left === null) return s;
  return s.active.left > passed ? lastCheer(s, s.active.left - passed) : closeCheer(s);
}

/** 出している 1 件を閉じ、待っていれば次を出す @param {Readonly<CheerState>} s @returns {CheerState} */
export function closeCheer(s) {
  const [id, ...queue] = s.queue;
  return { queue, active: id === undefined ? null : { id, left: null } };
}

/** 出している 1 件を、あと ms だけ出す（「名乗った」の知らせ。GD 221 章） @param {Readonly<CheerState>} s @param {number} ms @returns {CheerState} */
export function lastCheer(s, ms) {
  return { queue: s.queue, active: s.active && { id: s.active.id, left: ms } };
}

/** 出しているか、待っているバナーがあるか @param {Readonly<CheerState>} s @returns {boolean} */
export const cheerPending = (s) => s.active !== null || s.queue.length > 0;

/**
 * バナーの流れを持つ係。描画と時計は achievement-cheer.js。
 * @param {object} options
 * @param {() => boolean} options.blocked いま隠しているか（窓・敵の予告など）
 * @param {() => boolean} options.ended 冒険が終わったか
 * @param {(id: string | null) => void} options.show 出す 1 件が変わった（null は何も出さない）
 * @param {(count: number) => void} options.rest このあとに待っている数
 * @param {(id: string) => boolean} options.wear 称号を名乗る。名乗れたら true
 * @param {() => void} options.onDone 全部閉じ終わった
 * @param {number} options.wornMs 「名乗った」を見せる長さ
 * @returns {{ add: (ids: readonly string[]) => void, step: (passed: number) => void, close: () => boolean, wear: () => boolean, drop: () => void, pending: () => boolean }}
 *   close は見えている 1 件だけを閉じ、閉じたら true（隠れている間は何もしない）。wear は出している 1 件の称号を名乗る。drop は残りも捨てる
 */
export function createCheerControl({ blocked, ended, show, rest, wear, onDone, wornMs }) {
  let cheers = /** @type {CheerState} */ (NO_CHEER);
  /** @param {CheerState} next */
  const set = (next) => {
    const id = next.active?.id ?? null;
    const changed = id !== (cheers.active?.id ?? null);
    cheers = next;
    if (changed) show(id);
    rest(cheers.queue.length);
  };
  /** set のあと、これで全部終わったなら知らせる @param {CheerState} next */
  const advance = (next) => {
    if (next === cheers) return;
    const before = cheerPending(cheers);
    set(next);
    if (before && !cheerPending(cheers)) onDone();
  };
  return {
    add: (ids) => set(addCheers(cheers, ids)),
    step: (passed) => advance(stepCheers(cheers, { blocked: blocked(), ended: ended() }, passed)),
    close() {
      if (!cheers.active || blocked()) return false;
      advance(closeCheer(cheers));
      return true;
    },
    wear() {
      if (!cheers.active || cheers.active.left !== null || !wear(cheers.active.id)) return false;
      cheers = lastCheer(cheers, wornMs);
      return true;
    },
    drop: () => set(NO_CHEER),
    pending: () => cheerPending(cheers),
  };
}

/**
 * クラスを解放した直後の選択を、達成のバナーをすべて閉じるまで待たせるか（GD 220 章）。
 * @param {import("../core/reduce.js").GameState} state @param {boolean} pending バナーが残っているか @returns {boolean}
 */
export function cheerFirst(state, pending) {
  return pending && state.status === "playing" && currentChoice(state) === "allyPick" && state.allyPick?.kind === "class" && state.allyPick.unlock === true;
}

/** 赤く光る予告（溜め・地中からの飛び出し）が出ている敵がいるか。バナーで隠さないために待つ @param {import("../core/reduce.js").GameState} state @returns {boolean} */
export function omenShown(state) {
  return state.monsters.some((m) => Boolean(m.omen) || riseCells(state, m).length > 0);
}
