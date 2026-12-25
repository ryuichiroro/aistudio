// 計測専用（mates=best）: 「優秀な仲間」を連れて行けるだけ連れて始める（GD 278 章）。実際の出発処理を使い、普段のゲームには影響しない。
import { departSlots } from "../src/core/achievements.js";
import { classAdvice } from "../src/core/class-advice.js";
import { startWithStock } from "../src/core/expeditions.js";
import { rankOf } from "../src/core/stats.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { EXPEDITIONS } from "../src/data/expeditions.js";
import { STAT_KEYS } from "../src/data/rules.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** 連れて行った仲間の記録 @typedef {{ species: string, rank: string, ivs: import("../src/core/stats.js").Stats }} Mate */

/** 1 体め: ぬし専用モンスター。2 体め: 中ボス（仲間にしたときの能力が高い順に 5 種） */
export const BEST_SPECIES = Object.freeze({
  first: Object.freeze(["diazeal", "algadon", "abyssgar", "necrovas", "bargrea"]),
  second: Object.freeze(["tamezuchi", "irekawari", "marunomigame", "ashimoguri", "utsushimi"]),
});

/** 個体値（どの能力も同じ）。1 体めは SS（合計 75）、2 体めは S（合計 65） */
export const BEST_IVS = Object.freeze({ first: 15, second: 13 });

/** 連れて行ける数の上限（実績をすべて達成したとき） */
export const MATE_SLOTS = departSlots(ACHIEVEMENTS.map((a) => a.id));

/** シードで決まる 2 体。25 回で、すべての組み合わせを 1 回ずつ使う @param {number} seed @returns {Mate[]} */
export function matesFor(seed) {
  const { first, second } = BEST_SPECIES;
  const n = seed - 1;
  const pick = /** @type {const} */ ([[first[n % first.length], BEST_IVS.first], [second[(n + Math.floor(n / first.length)) % second.length], BEST_IVS.second]]);
  return pick.map(([species, iv]) => {
    const ivs = /** @type {Mate["ivs"]} */ (Object.fromEntries(STAT_KEYS.map((k) => [k, iv])));
    return { species, rank: rankOf(ivs), ivs };
  });
}

/** 優秀な仲間を Lv1 で連れて始める。クラスは、おすすめのもの @param {GameState} state まだ動いていない冒険 @param {number} seed @returns {GameState} */
export function withBestMates(state, seed) {
  return matesFor(seed).reduce((s, { species, ivs }, i) => {
    const lord = i === 0 ? { nushi: true, title: 0 } : {};
    const next = startWithStock(s, { id: i + 1, species, ivs, shiny: false, name: "", ...lord }, classAdvice({ species, ivs, skills: [] }).best, MATE_SLOTS, EXPEDITIONS.startLevel);
    if (next === s) throw new Error(`同行枠に入れなかった: ${seed} / ${species}`);
    return next;
  }, state);
}
