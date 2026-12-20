// 実績の保存と、達成したときのログ（GD 188 章）。判定は core/achievements.js。
import { createStore } from "@kit/storage";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../data/achievements.js";
import { isAchieved, newAchievements, openDungeons } from "../core/achievements.js";
import { pushLog } from "../core/log.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage */
export function createAchievementStore(storage) {
  return createStore({ ...ACHIEVEMENT_STORE, defaults: /** @type {import("../core/achievements.js").Achieved} */ ({ done: [] }), validate: isAchieved, storage });
}

/**
 * 起動時に、これまでの記録で満たしている実績を知らせずに達成済みにする。
 * @param {{ store: ReturnType<typeof createAchievementStore>, records: import("../core/achievements.js").Records, enabled: boolean }} options enabled が false（開発用の ?debug）なら達成も保存もしない
 */
export function createAchievements({ store, records, enabled }) {
  let done = store.load().done;
  /** @param {readonly import("../core/log.js").GameEvent[]} events @param {import("../core/achievements.js").Records} known @returns {string[]} 新しく達成した id */
  const achieve = (events, known) => {
    const fresh = enabled ? newAchievements(events, known, done) : [];
    if (fresh.length > 0) {
      done = [...done, ...fresh];
      store.save({ done });
    }
    return fresh;
  };
  achieve([], records);
  return {
    /** 1 ターン進んだあとの state を渡す。新しく達成したら、ログに足した state を返す（なければ同じ state） @param {GameState} state @returns {GameState} */
    check(state) {
      const fresh = achieve(state.events, { cleared: false });
      if (fresh.length === 0) return state;
      const next = { ...state, log: [...state.log] };
      for (const a of ACHIEVEMENTS) if (fresh.includes(a.id)) pushLog(next, a.log);
      return next;
    },
    /** 達成済みの id */
    done: () => done,
    /** いま選べるダンジョン */
    dungeons: () => openDungeons(done),
  };
}
