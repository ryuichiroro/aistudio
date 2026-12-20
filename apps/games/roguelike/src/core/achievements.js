// 実績の判定（GD 188 章）。純粋関数だけ。保存と通知は input/achievements.js。
import { ACHIEVEMENTS } from "../data/achievements.js";
import { DUNGEONS } from "../data/dungeons.js";
import { bossesCleared } from "./expeditions.js";

/** @typedef {import("./log.js").GameEvent} GameEvent */
/** @typedef {{ cleared: boolean }} Records これまでの記録のうち、実績の判定に使うもの */
/** @typedef {{ done: string[] }} Achieved 保存する達成状態（達成した実績の id） */

/** 条件の種類 → 満たしたか @type {Readonly<Record<import("../data/achievements.js").Achievement["when"], (events: readonly GameEvent[], records: Records) => boolean>>} */
const CONDITIONS = Object.freeze({
  clear: (events, records) => records.cleared || events.some((e) => e.kind === "defeat" && e.boss),
});

/**
 * 新しく達成した実績の id（定義の順）。達成済みのものは返さない。
 * @param {readonly GameEvent[]} events そのターンの事実（state.events）
 * @param {Records} records これまでの記録
 * @param {readonly string[]} done 達成済みの id
 * @returns {string[]}
 */
export function newAchievements(events, records, done) {
  return ACHIEVEMENTS.filter((a) => !done.includes(a.id) && CONDITIONS[a.when](events, records)).map((a) => a.id);
}

/**
 * 既存の記録をまとめる。クリア記録ができる前の踏破も、ハイスコアと図鑑の大ボス撃破から分かる。
 * @param {import("./expeditions.js").Expeditions} expeditions
 * @param {readonly import("./highscores.js").ScoreEntry[]} scores
 * @param {import("./dex.js").Dex} dex
 * @returns {Records}
 */
export function recordsOf(expeditions, scores, dex) {
  return { cleared: expeditions.clears.length > 0 || scores.some((s) => s.cleared) || bossesCleared(dex) > 0 };
}

/**
 * 選べるダンジョン（解放する実績がないものは最初から選べる）。
 * @param {readonly string[]} done 達成済みの id
 * @returns {Readonly<import("../data/dungeons.js").Dungeon>[]}
 */
export function openDungeons(done) {
  return DUNGEONS.filter((d) => {
    const keys = ACHIEVEMENTS.filter((a) => a.unlocks === d.id);
    return keys.length === 0 || keys.some((a) => done.includes(a.id));
  });
}

/**
 * 保存された値が達成状態の形か。
 * @param {unknown} v
 * @returns {v is Achieved}
 */
export function isAchieved(v) {
  return v !== null && typeof v === "object" && "done" in v && Array.isArray(v.done) && v.done.every((id) => typeof id === "string");
}
