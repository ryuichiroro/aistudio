// 出たばかりの窓を、連打で読む前に閉じないようにする（GD 225 章）。DOM を使わない。どの窓でも使える。
import { OPEN_GUARD_MS } from "../data/view.js";

/**
 * @param {() => number} [now] 今の時刻（ミリ秒）
 * @param {number} [ms] 出てから閉じられるようになるまで
 * @returns {{ open: () => void, ready: () => boolean }} open は窓が出たときに呼ぶ。ready は閉じてよいか
 */
export function createOpenGuard(now = () => performance.now(), ms = OPEN_GUARD_MS) {
  let at = -Infinity;
  return { open() { at = now(); }, ready: () => now() - at >= ms };
}
