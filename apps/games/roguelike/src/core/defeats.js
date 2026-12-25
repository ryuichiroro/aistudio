// ゲームオーバーの記録（GD 261 章）: 新しい順に DEFEATS.limit 件まで。純粋関数。保存は input/expeditions.js。
import { DEFEATS } from "../data/ending.js";
import { DUNGEONS } from "../data/dungeons.js";
import { finalParty, withSoundFinal } from "./final-party.js";
import { scoreOf } from "./progress.js";

/** run は冒険の id、at は日時、time はダンジョン時間（秒。測れていなければ null）。final は壊れていたときだけない @typedef {{ run: string, at: number, dungeon?: import("../data/dungeons.js").DungeonId, floor: number, level: number, turns: number, time: number | null, score: number, seed: number, final?: import("./final-party.js").FinalParty }} DefeatEntry */

/** 倒れて終わった冒険の記録（倒れていないか、id のない冒険なら null） @param {import("./reduce.js").GameState} state @param {number | null} time @param {number} at @returns {DefeatEntry | null} */
export function defeatEntry(state, time, at) {
  if (state.status !== "dead" || !state.adventureId) return null;
  return { run: state.adventureId, at, floor: state.floor, level: state.player.level, turns: state.turn, time, score: scoreOf(state), seed: state.seed, final: finalParty(state) };
}

/** 先頭に足した一覧。同じ冒険は 2 件にしない（同じ一覧を返す） @param {DefeatEntry[]} list @param {DefeatEntry} entry @param {number} [limit] @returns {DefeatEntry[]} */
export function addDefeat(list, entry, limit = DEFEATS.limit) {
  return list.some((e) => e.run === entry.run) ? list : [entry, ...list].slice(0, limit);
}

/** @param {any} e */
const sound = (e) => e !== null && typeof e === "object" && typeof e.run === "string" && e.run !== ""
  && [e.at, e.floor, e.level, e.turns, e.score, e.seed].every((n) => Number.isSafeInteger(n) && n >= 0) && (e.time === null || Number.isFinite(e.time))
  && (e.dungeon === undefined || DUNGEONS.some((d) => d.id === e.dungeon));

/** 読めない記録だけを除き、最終パーティーだけが壊れていればその項目だけを捨てる @param {readonly unknown[]} list @returns {DefeatEntry[]} */
export const soundDefeats = (list) => /** @type {DefeatEntry[]} */ (list.filter(sound)).map(withSoundFinal);
