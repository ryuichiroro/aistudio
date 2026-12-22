// 途中セーブ。今回の実績は道しるべで巻き戻す state の外に置く。
import { createStore } from "@kit/storage";
import { tidyBag } from "../core/bag.js";
import { isSavedGame, migrateSavedGame, resumeChoices } from "../core/save.js";
import { SAVE } from "../data/rules.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {GameState & { runAchievementIds?: readonly string[] }} RunSave */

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
      if (!loaded) return { saved: null, runIds: [] };
      const { runAchievementIds, ...state } = loaded;
      const saved = tidyBag(state); // 重ねられなかったころの持ち物をまとめる（GD 109 章）
      resumeChoices(saved);
      return { saved, runIds: runAchievementIds ?? [] };
    },
    /** @param {GameState | null} state null は途中セーブを消す @param {readonly string[]} ids 今回獲得した実績の id */
    save(state, ids) {
      if (enabled) store.save(state && ids.length ? { ...state, runAchievementIds: ids } : state);
    },
  };
}
