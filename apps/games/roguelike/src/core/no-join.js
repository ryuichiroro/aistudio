// 設定「仲間にしない」（GD 258 章）: そのターンに出た申し出を、窓で断ったときと同じ処理で断る。抽選はいつもどおり済んでいるので、乱数の進み方は変わらない。
import { NO_JOIN_TEXT } from "../data/no-join.js";
import { answerOffer } from "./allies.js";
import { answerBossOffer } from "./boss-recruit.js";
import { copyState } from "./copy.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/** 待っている申し出をすべて断った state。そのターンの事実は残し、断った回数（event の decline）には数えない @param {GameState} state @returns {GameState} */
function declineAll(state) {
  if (!state.offer && !state.bossOffer) return state;
  const draft = copyState(state);
  while (draft.offer) answerOffer(draft, false);
  return { ...answerBossOffer(draft, false), events: state.events };
}

/**
 * before から after へ進んだターンに出た申し出を断る。前から出ている申し出があれば何もしない（答えるまで次のターンは進まないので、混ざらない）。
 * 同じターンに道しるべで覚えた冒険に入った申し出も断る。
 * @param {GameState} before @param {GameState} after
 * @returns {GameState}
 */
export function declineNew(before, after) {
  if (after === before || before.offer || before.bossOffer) return after;
  const next = declineAll(after);
  const { checkpoint } = next;
  if (!checkpoint || checkpoint === before.checkpoint) return next;
  const kept = declineAll(/** @type {GameState} */ (checkpoint));
  return kept === checkpoint ? next : { ...next, checkpoint: kept };
}

/** オンのまま冒険を始めたか再開したことを、ログに 1 行足す @param {GameState} state @returns {GameState} */
export function noteNoJoin(state) {
  const next = { ...state, log: [...state.log] };
  pushLog(next, NO_JOIN_TEXT.log);
  return next;
}
