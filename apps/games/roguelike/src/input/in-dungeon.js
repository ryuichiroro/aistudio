// 記録に、どのダンジョンの冒険だったかを足す（GD 189 章）。
import { dungeonById } from "../data/dungeons.js";

/**
 * @template {object} T
 * @param {T} entry クリア記録かハイスコアの 1 件
 * @param {Pick<import("../core/reduce.js").GameState, "dungeon">} state 終わった冒険
 * @returns {T & { dungeon: import("../data/dungeons.js").DungeonId }}
 */
export const inDungeon = (entry, state) => ({ ...entry, dungeon: dungeonById(state.dungeon).id });
