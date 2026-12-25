// 途中セーブ。今回の実績と援護の累計は道しるべで巻き戻す state の外に置く。
import { createStore } from "@kit/storage";
import { savedCount } from "../core/achievement-counts.js";
import { tidyBag } from "../core/bag.js";
import { isSavedGame, migrateSavedGame, resumeChoices } from "../core/save.js";
import { SAVE } from "../data/rules.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {GameState & { runAchievementIds?: readonly string[], supportCount?: number }} RunSave */

/**
 * @param {boolean} enabled ?seed= と ?debug では途中セーブを使わない
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createRunSave(enabled, storage) {
  const store = createStore({ ...SAVE, storage, migrate: migrateSavedGame, defaults: /** @type {RunSave | null} */ (null),
    validate: /** @returns {v is RunSave | null} */ (/** @type {unknown} */ v) => v === null || isSavedGame(v),
  });
  return {
    load() {
      const loaded = enabled ? store.load() : null;
      if (!loaded) return { saved: null, runIds: [], supports: 0 };
      const { runAchievementIds, supportCount, ...state } = loaded;
      const saved = tidyBag(state); // 重ねられなかったころの持ち物をまとめる（GD 109 章）
      resumeChoices(saved);
      return { saved, runIds: runAchievementIds ?? [], supports: savedCount(supportCount) };
    },
    /** @param {GameState | null} state null は途中セーブを消す @param {readonly string[]} ids 今回獲得した実績の id @param {number} [supports] 後ろからの援護の累計（実績の保存より新しいことがある。GD 260 章） */
    save(state, ids, supports = 0) {
      if (enabled) store.save(state && { ...state, ...(ids.length ? { runAchievementIds: ids } : {}), ...(supports > 0 ? { supportCount: supports } : {}) });
    },
  };
}
