// 続きものの実績で数えるもの（GD 260 章）: 援護の回数、クリアの回数と主人公の人数。純粋関数だけ。
import { HERO_CHOICES } from "../data/hero-look.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./expeditions.js").ClearEntry} ClearEntry */

/** そのターンの、後ろからの援護の数（外れた援護も 1 回） @param {readonly import("./log.js").GameEvent[]} events @returns {number} */
export function supportsMade(events) {
  return events.filter((e) => e.kind === "attack" && e.allySupport === true).length;
}

/** 保存された累計を読む（なければ・壊れていれば 0） @param {unknown} n @returns {number} */
export const savedCount = (n) => (typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : 0);

/**
 * クリア記録から分かる、クリアの回数と、クリアした主人公の人数（id のない前の記録は人数に入れない）。
 * @param {readonly Pick<ClearEntry, "run" | "hero">[]} clears 保存された記録
 * @param {GameState} [state] クリアした冒険。記録に書かれる前でも 1 回と数え、書かれたあとは二重に数えない
 * @returns {{ clears: number, clearHeroes: number }}
 */
export function clearCounts(clears, state) {
  const run = state?.status === "cleared" ? state.adventureId : undefined;
  const all = run && !clears.some((c) => c.run === run) ? [...clears, { run, hero: state?.hero }] : clears;
  return { clears: all.length, clearHeroes: HERO_CHOICES.filter((h) => all.some((c) => c.hero === h.id)).length };
}
