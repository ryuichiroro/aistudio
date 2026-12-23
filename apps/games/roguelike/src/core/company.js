// その冒険で一度でも仲間がいたか（GD 233 章。実績「孤高のパレード」）。乱数も冒険の結果も変えない。
import { lostAllies } from "./revive.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 一度でも仲間がいた冒険か。印（hadAlly）と仲間にした数のほか、印のない古い途中セーブのために、今いる仲間と倒れた仲間も見る。
 * @param {GameState} state
 * @returns {boolean}
 */
export function hadAlly(state) {
  return state.hadAlly === true || state.recruits > 0 || state.allies.length > 0 || lostAllies(state).length > 0;
}

/**
 * 仲間がいた印を残す。仲間にした数で分かる冒険には足さない。draft を書き換える。
 * @param {GameState} draft
 * @param {GameState} [seen] 仲間がいたかを見る冒険（既定は draft。やり直しでは倒れたときの冒険）
 */
export function keepCompany(draft, seen = draft) {
  if (draft.recruits === 0 && hadAlly(seen)) draft.hadAlly = true;
}
