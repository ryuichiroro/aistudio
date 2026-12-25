// 倒れたときのやり直し（GD 96 章）: 道しるべに触れるたびに、そのときの冒険を丸ごと覚え、倒れたら 1 回の冒険で 1 度だけそこへ戻れる。
import { MESSAGES } from "../data/messages.js";
import { lostAllies, reviveAlly } from "./revive.js";
import { copyState } from "./copy.js";
import { keepCompany } from "./company.js";
import { endBeat } from "./beat.js";
import { distance } from "./body.js";
import { allyPower, playerPower } from "./effective.js";
import { pushLog } from "./log.js";
import { noAilments } from "./skills.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * このターンで道しるべに乗ったか、そこで加護を使ったなら、今の冒険を覚える（前に覚えたものと入れ替える）。もうやり直したあとは覚えない。draft を書き換える。
 * @param {GameState} draft
 * @param {GameState} before ターンの前の state
 */
export function keepCheckpoint(draft, before) {
  if (draft.checkpoint === null || draft.status !== "playing") return;
  const here = (/** @type {GameState} */ s) => (s.waypoints ?? []).find((w) => distance(w, draft.player) === 0);
  const now = here(draft);
  if (!now || (distance(before.player, draft.player) === 0 && here(before)?.used === now.used)) return;
  const { checkpoint: _, ...rest } = copyState(draft);
  draft.checkpoint = rest;
}

/**
 * 倒れていて、まだやり直せるか。
 * @param {GameState} state
 * @returns {boolean}
 */
export function canRetry(state) {
  return state.status === "dead" && Boolean(state.checkpoint);
}

/**
 * 最後に触れた道しるべの時点へ戻した冒険（canRetry でなければ同じ state）。自分と仲間の HP は全回復し、状態異常は消える。
 * 乱数だけは倒れたときの続きを使うので、同じことをくり返しても同じ結果にはならない。checkpoint は null（使い切った）になる。
 * @param {GameState} state
 * @returns {GameState}
 */
export function retry(state) {
  if (!canRetry(state)) return state;
  const draft = copyState(/** @type {GameState} */ (state.checkpoint));
  const { name: _, ...player } = draft.player;
  draft.player = { ...player, ail: noAilments(), ...(state.player.name === undefined ? {} : { name: state.player.name }) };
  endBeat(draft.player);
  draft.player.hp = playerPower(draft).hp;
  const fallen = lostAllies(state);
  for (const a of draft.allies) {
    a.ail = noAilments();
    endBeat(a);
    if (fallen.some((old) => old.id === a.id)) reviveAlly(draft, a, 1);
    else a.hp = allyPower(a).hp;
  }
  // やり直す前に倒れた仲間は、よみがえらせる候補には残すが、最後の戦いで倒れた仲間には数えない（GD 261 章）
  const unmarked = (/** @type {import("./monster.js").Ally} */ { down: _down, ...ally }) => ally;
  if (draft.lost) draft.lost = draft.lost.map(unmarked);
  if (draft.fallen) draft.fallen = unmarked(draft.fallen);
  keepCompany(draft, state); // 戻す前に仲間がいたことは巻き戻さない（GD 233 章）
  delete draft.critStreak; // 会心の続きは 0 から（GD 245 章）
  draft.checkpoint = null;
  draft.rngState = state.rngState;
  if (state.adventureId) draft.adventureId = state.adventureId;
  pushLog(draft, MESSAGES.retried);
  return draft;
}
