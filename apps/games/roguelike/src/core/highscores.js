// ハイスコア（GD 11 章）: 冒険の結果を記録にして、上位 HIGH_SCORES.limit 件の一覧に入れる。保存は main.js（@kit/storage）。
import { HIGH_SCORES } from "../data/rules.js";
import { scoreOf } from "./progress.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 回の冒険の記録。
 * @typedef {object} ScoreEntry
 * @property {number} score
 * @property {number} floor 到達階
 * @property {number} level
 * @property {number} kills
 * @property {number} recruits
 * @property {boolean} cleared
 * @property {number} seed
 */

/**
 * 終わった冒険の記録。
 * @param {GameState} state
 * @returns {ScoreEntry}
 */
export function scoreEntry(state) {
  return {
    score: scoreOf(state), floor: state.floor, level: state.player.level, kills: state.kills,
    recruits: state.recruits, cleared: state.status === "cleared", seed: state.seed,
  };
}

/**
 * 一覧に記録を入れた新しい一覧（スコアの高い順、同点は先の記録が上、上位 limit 件）と、入った順位（0 始まり、入らなければ −1）。
 * @param {readonly ScoreEntry[]} list
 * @param {ScoreEntry} entry
 * @param {number} [limit]
 * @returns {{ list: ScoreEntry[], rank: number }}
 */
export function addHighScore(list, entry, limit = HIGH_SCORES.limit) {
  const at = list.findIndex((e) => e.score < entry.score);
  const index = at < 0 ? list.length : at;
  const next = [...list.slice(0, index), entry, ...list.slice(index)].slice(0, limit);
  return { list: next, rank: index < limit ? index : -1 };
}

/**
 * 保存から読んだ値がハイスコアの一覧の形か（@kit/storage の validate に渡す）。
 * @param {unknown} value
 * @returns {value is ScoreEntry[]}
 */
export function isHighScoreList(value) {
  const nums = ["score", "floor", "level", "kills", "recruits", "seed"];
  return Array.isArray(value) && value.every((e) => e !== null && typeof e === "object"
    && nums.every((k) => Number.isFinite(e[k])) && typeof e.cleared === "boolean");
}
