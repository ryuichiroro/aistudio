// ボスの案内の大きな文字を、いつまで出してよいか（GD 255 章）。DOM を使わない。
import { bossInView } from "../core/vision.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 案内の文字を出したままでよいか。元の敵 by が見えない・倒れた、階を移った、冒険が終わったときは false。
 * @param {GameState} next
 * @param {GameState} prev 前の state
 * @param {number} by
 * @returns {boolean}
 */
export function hintStays(next, prev, by) {
  if (next.status !== "playing" || next.floor !== prev.floor) return false;
  const m = next.monsters.find((x) => x.id === by);
  return m !== undefined && bossInView(next, m);
}
