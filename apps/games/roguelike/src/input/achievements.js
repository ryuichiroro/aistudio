// 実績の保存と、達成したときのログ（GD 188 章）。判定は core/achievements.js。
import { createStore } from "@kit/storage";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../data/achievements.js";
import { departSlots, hasTopAlly, isAchieved, newAchievements, openDungeons, recordsInRun } from "../core/achievements.js";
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
  /** 新しく達成した実績をログに足した state（なければ同じ state） @param {GameState} state @param {readonly string[]} fresh @returns {GameState} */
  const announce = (state, fresh) => {
    if (fresh.length === 0) return state;
    const next = { ...state, log: [...state.log] };
    for (const a of ACHIEVEMENTS) if (fresh.includes(a.id)) pushLog(next, a.log);
    return next;
  };
  achieve([], records);
  return {
    /** 1 ターン進んだあとの state を渡す。新しく達成したら、その場で保存し、ログに足した state を返す（なければ同じ state） @param {GameState} state @returns {GameState} */
    check: (state) => announce(state, achieve(state.events, recordsInRun(state))),
    /** クリア後にストックが変わったとき（登録・更新）に渡す。返すものは check と同じ @param {GameState} state @param {readonly import("../core/expeditions.js").StockEntry[]} stock @returns {GameState} */
    checkStock: (state, stock) => announce(state, achieve([], { cleared: false, topAlly: hasTopAlly(stock) })),
    /** 達成済みの id */
    done: () => done,
    /** いま選べるダンジョン */
    dungeons: () => openDungeons(done),
    /** いま出発時にストックから連れて行ける数 */
    departSlots: () => departSlots(done),
  };
}
