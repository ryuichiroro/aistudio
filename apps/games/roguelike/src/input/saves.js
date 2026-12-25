// 冒険と記録の保存先をまとめて開く。最初に旧キーからの引っ越しを済ませるので、main.js はほかの保存を読む前に呼ぶ。
import { createStore, moveKeys } from "@kit/storage";
import { emptyDex, isDex } from "../core/dex.js";
import { isHighScoreList } from "../core/highscores.js";
import { DEX_STORE } from "../data/dex.js";
import { GUIDE_STORE } from "../data/guide.js";
import { HIGH_SCORES } from "../data/rules.js";
import { MOVED_KEYS, MOVED_MARK } from "../data/save-keys.js";
import { createAchievementStore } from "./achievements.js";
import { createCollectionStore } from "./collection.js";
import { createDefeatStore } from "./defeats.js";
import { createExpeditionStore } from "./expeditions.js";
import { isGuideSeen } from "./guide.js";
import { createRunClock } from "./run-clock.js";
import { createRunSave } from "./run-save.js";
import { createTips } from "./tips.js";
import { createHeroLookStore, createHeroNameStore } from "./title.js";

/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */

/**
 * @param {{ useRun: boolean, storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> }} options useRun は途中セーブと冒険の時間を使うか（?seed= と ?debug では使わない）。storage の既定は localStorage
 */
export function openSaves({ useRun, storage: raw }) {
  const storage = moveKeys({ keys: MOVED_KEYS, doneKey: MOVED_MARK, storage: raw });
  return {
    run: createRunSave(useRun, storage),
    /** ダンジョン時間（GD 56 章） */
    clock: createRunClock({ persist: useRun, storage }),
    scores: createStore({ key: HIGH_SCORES.key, version: HIGH_SCORES.version, defaults: /** @type {ScoreEntry[]} */ ([]), validate: isHighScoreList, storage }),
    /** 図鑑（GD 31 章） */
    dex: createStore({ key: DEX_STORE.key, version: DEX_STORE.version, defaults: emptyDex(), validate: isDex, storage }),
    /** 図鑑のマップと BGM（GD 269 章） */
    collection: createCollectionStore(storage),
    /** 実績（GD 188 章） */
    achievements: createAchievementStore(storage),
    expeditions: createExpeditionStore(storage),
    /** ゲームオーバーの記録（GD 261 章） */
    defeats: createDefeatStore(storage),
    heroName: createHeroNameStore(storage),
    heroLook: createHeroLookStore(storage),
    /** 遊び方を見たか（GD 49 章） */
    guide: createStore({ key: GUIDE_STORE.key, version: GUIDE_STORE.version, defaults: { seen: false }, validate: isGuideSeen, storage }),
    tip: createTips(storage),
  };
}
