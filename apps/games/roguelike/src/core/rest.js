// 道しるべの加護（GD 59 章）: 道しるべ 1 つにつき 1 回だけ、上に立って「みんなの HP と満腹度を回復」か「倒れた仲間を 1 体よみがえらせる」のどちらかを選べる。
import { MESSAGES } from "../data/messages.js";
import { RECRUIT, SATIETY, WAYPOINTS } from "../data/rules.js";
import { freeCellNear } from "./allies.js";
import { distance } from "./body.js";
import { allyPower, playerPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { unitName } from "./unit-name.js";
import { bringBack, lostAllies } from "./revive.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 主人公が、加護の残っている道しるべの上にいるか。
 * @param {GameState} state
 * @returns {boolean}
 */
export function canRest(state) {
  return state.status === "playing" && (state.waypoints ?? []).some((w) => !w.used && distance(w, state.player) === 0);
}

/**
 * 回復する意味があるか（主人公か仲間のだれかの HP か、満腹度が減っている）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function needsRest(state) {
  return state.player.satiety < SATIETY.max || state.player.hp < playerPower(state).hp || state.allies.some((a) => a.hp < allyPower(a).hp);
}

/**
 * この行動ができるか。ally を省けば回復、あれば倒れたその id の仲間をよみがえらせる（仲間に空きが要る）。
 * @param {GameState} state
 * @param {number} [ally]
 * @returns {boolean}
 */
export function restAllowed(state, ally) {
  if (!canRest(state)) return false;
  if (ally === undefined) return needsRest(state);
  return state.allies.length < RECRUIT.maxAllies && lostAllies(state).some((a) => a.id === ally) && freeCellNear(state, state.player) !== null;
}

/**
 * 加護を使う（restAllowed のときだけ呼ぶ）。draft を書き換える。
 * @param {GameState} draft
 * @param {number} [ally]
 */
export function rest(draft, ally) {
  draft.waypoints = (draft.waypoints ?? []).map((w) => (distance(w, draft.player) === 0 ? { ...w, used: true } : w));
  if (ally !== undefined) {
    const old = lostAllies(draft).find((a) => a.id === ally);
    const back = old && bringBack(draft, old, WAYPOINTS.reviveHp);
    if (back) pushLog(draft, MESSAGES.restRevived(unitName(draft, back)));
    return;
  }
  pushLog(draft, MESSAGES.restHealed);
  /** @param {{ hp: number }} u @param {number} max @param {"player" | number} unit */
  const heal = (u, max, unit) => {
    const amount = Math.min(max - u.hp, Math.ceil(max * WAYPOINTS.healRate));
    if (amount <= 0) return;
    u.hp += amount;
    pushEvent(draft, { kind: "heal", unit, amount });
  };
  draft.player.satiety = Math.min(SATIETY.max, draft.player.satiety + WAYPOINTS.satiety);
  heal(draft.player, playerPower(draft).hp, "player");
  for (const a of draft.allies) heal(a, allyPower(a).hp, a.id);
}
