// ダンジョン時間（GD 56 章）: 1 回の冒険で実際に遊んだ時間を数える。core は時計を持てないので、state とは別に画面側で数えて別のキーに保存する。
import { createStore } from "@kit/storage";
import { RUN_CLOCK } from "../data/rules.js";

/** @typedef {{ seed: number, ms: number }} RunTime どの冒険（シード）の、ここまでの時間 */

/** @param {unknown} v @returns {v is RunTime | null} */
const isRunTime = (v) => v === null || (typeof v === "object" && "seed" in v && Number.isFinite(v.seed) && "ms" in v && typeof v.ms === "number" && v.ms >= 0);

/**
 * 冒険の時計を作る。操作のたびに tick を呼ぶと、前の操作からの時間を足す。間が RUN_CLOCK.idleMs を超えた分は数えない（席を外した・別の画面を見ていた・閉じていた時間を除く）。
 * @param {{ persist: boolean, now?: () => number, storage?: Pick<Storage, "getItem" | "setItem"> }} options persist は途中の時間を保存するか（途中セーブを使うときだけ）
 */
export function createRunClock({ persist, now = () => performance.now(), storage }) {
  const store = createStore({ key: RUN_CLOCK.key, version: RUN_CLOCK.version, defaults: /** @type {RunTime | null} */ (null), validate: isRunTime, storage });
  /** 数えている冒険。null は止まっている @type {RunTime | null} */
  let run = null;
  let last = 0;
  /** タイトルに戻っている間の、止めた冒険 @type {RunTime | null} */
  let held = null;
  const tick = () => {
    if (!run) return;
    const at = now();
    run.ms += Math.min(RUN_CLOCK.idleMs, Math.max(0, at - last));
    last = at;
    if (persist) store.save(run);
  };
  return {
    /**
     * 数え始める。resumed なら保存した続きから（時間の保存がない古い冒険は測れないので数えない）。
     * @param {number} seed @param {boolean} resumed
     */
    begin(seed, resumed) {
      const saved = resumed ? (held?.seed === seed ? held : store.load()) : null;
      held = null;
      run = !resumed ? { seed, ms: 0 } : saved?.seed === seed ? saved : null;
      last = now();
    },
    tick,
    /** タイトルに戻った: ここまでの時間を残して止める。続きは begin(seed, true)（GD 90 章） */
    pause() { tick(); held = run; run = null; },
    /** 今までの秒数（表示用。席を外している間は RUN_CLOCK.idleMs で止まって見える）。測れていなければ null @returns {number | null} */
    seconds: () => (run ? Math.floor((run.ms + Math.min(RUN_CLOCK.idleMs, Math.max(0, now() - last))) / 1000) : null),
    /** 冒険が終わった: 止めて、かかった秒数を返す（測れていなければ null） @returns {number | null} */
    finish() {
      tick();
      const seconds = run ? Math.floor(run.ms / 1000) : null;
      run = null;
      if (persist) store.save(null);
      return seconds;
    },
  };
}
