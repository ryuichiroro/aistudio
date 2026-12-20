// 実績の保存と、達成したときのログ（GD 188 章）。判定は core/achievements.js。
import { createStore } from "@kit/storage";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../data/achievements.js";
import { activePerks, departSlots, hasTopAlly, isAchieved, migrateAchieved, newAchievements, nushiJoined, nushiTotal, isPassive, openDungeons, recordsInRun, stockLevel, withPerks } from "../core/achievements.js";
import { pushLog } from "../core/log.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage */
export function createAchievementStore(storage) {
  return createStore({ ...ACHIEVEMENT_STORE, defaults: /** @type {import("../core/achievements.js").Achieved} */ ({ done: [] }), validate: isAchieved, migrate: migrateAchieved, storage });
}

/**
 * 起動時に、これまでの記録で満たしている実績を知らせずに達成済みにする。
 * @param {{ store: ReturnType<typeof createAchievementStore>, records: import("../core/achievements.js").Records, enabled: boolean, runIds?: readonly string[], onEarned?: (ids: readonly string[]) => void }} options enabled が false（開発用の ?debug）なら達成も保存もしない。runIds は途中セーブの獲得分。onEarned は新しく達成したときに呼ぶ（起動時の分は呼ばない）。
 */
export function createAchievements({ store, records, enabled, runIds, onEarned }) {
  const saved = store.load();
  let done = saved.done;
  /** 効果を OFF にした実績の id（GD 199 章） @type {string[]} */
  let off = Array.isArray(saved.off) ? saved.off.filter((id) => typeof id === "string") : [];
  const active = () => activePerks(done, off);
  const save = () => store.save({ done, nushi, ...(off.length > 0 ? { off } : {}) });
  let earned = enabled && Array.isArray(runIds) ? runIds.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)) : [];
  /** 仲間にしたぬしの累計。加わったターンに保存し、減らさない */
  let nushi = nushiTotal(saved, records);
  let savedNushi = saved.nushi;
  /** @param {readonly import("../core/log.js").GameEvent[]} events @param {import("../core/achievements.js").Records} known @returns {string[]} 新しく達成した id */
  const achieve = (events, known) => {
    const fresh = enabled ? newAchievements(events, known, done) : [];
    if (enabled && (fresh.length > 0 || nushi !== (savedNushi ?? 0))) {
      done = [...done, ...fresh];
      save();
      savedNushi = nushi;
    }
    return fresh;
  };
  /** 新しく達成した実績をログに足した state（なければ同じ state） @param {GameState} state @param {readonly string[]} fresh @returns {GameState} */
  const announce = (state, fresh) => {
    if (fresh.length === 0) return state;
    earned = [...earned, ...fresh];
    onEarned?.(fresh);
    const next = { ...withPerks(state, active()), log: [...state.log] };
    for (const a of ACHIEVEMENTS) if (fresh.includes(a.id)) pushLog(next, a.log);
    return next;
  };
  achieve([], { ...records, nushi });
  return {
    /** 今回の実績を引き継ぐのは、同じ冒険の続きから始めるとき @param {boolean} resumed */
    begin: (resumed) => { if (!resumed) earned = []; },
    /** 今回獲得した実績の id @returns {readonly string[]} */
    earned: () => earned,
    /** 1 ターン進んだあとの state を、1 ターンに 1 度だけ渡す（ぬしの累計を数えるため）。新しく達成したら、その場で保存し、ログに足した state を返す（途中で加わった仲間にも、達成済みの効果を載せる。変わらなければ同じ state） @param {GameState} state @returns {GameState} */
    check: (state) => {
      nushi += nushiJoined(state.events);
      return announce(withPerks(state, active()), achieve(state.events, recordsInRun(state, nushi)));
    },
    /** クリア後にストックが変わったとき（登録・更新）に渡す。返すものは check と同じ @param {GameState} state @param {readonly import("../core/expeditions.js").StockEntry[]} stock @returns {GameState} */
    checkStock: (state, stock) => announce(state, achieve([], { cleared: false, topAlly: hasTopAlly(stock), topTeam: false, nushi, fuse: 0, heroMax: false, allyMax: false })),
    /** 冒険を始める・続ける・やり直すときの state に、達成済みで ON の実績の効果（合成の上がり幅・称号・仲間の極意）を載せる @param {GameState} state @returns {GameState} */
    equip: (state) => withPerks(state, active()),
    /** 効果を OFF にした実績の id */
    off: () => off,
    /** 達成済みのパッシブの ON / OFF を切り替えて保存する。効くのは次に equip したとき @param {string} id @returns {boolean} 切り替えたか */
    toggle(id) {
      if (!enabled || !done.includes(id) || !ACHIEVEMENTS.some((a) => a.id === id && isPassive(a))) return false;
      off = off.includes(id) ? off.filter((x) => x !== id) : [...off, id];
      save();
      return true;
    },
    /** 達成済みの id */
    done: () => done,
    /** いま選べるダンジョン */
    dungeons: () => openDungeons(done),
    /** いま出発時にストックから連れて行ける数 */
    departSlots: () => departSlots(active()),
    /** いまストックから連れて行く仲間が始まる Lv */
    stockLevel: () => stockLevel(active()),
  };
}
