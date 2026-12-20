// 実績の判定（GD 188 章）。純粋関数だけ。保存と通知は input/achievements.js。
import { ACHIEVEMENTS, NUSHI_GOAL, TOP_ALLY_RANK } from "../data/achievements.js";
import { DUNGEONS } from "../data/dungeons.js";
import { EXPEDITIONS } from "../data/expeditions.js";
import { withBossMate } from "./boss-recruit.js";
import { bossesCleared } from "./expeditions.js";
import { lostAllies } from "./revive.js";
import { rankOf } from "./stats.js";

/** @typedef {import("./log.js").GameEvent} GameEvent */
/** @typedef {{ cleared: boolean, topAlly: boolean, nushi: number }} Records 記録や隊のうち、実績の判定に使うもの。topAlly は SS の仲間がいるか、nushi は仲間にしたぬしの累計 */
/** @typedef {{ done: string[], nushi?: number }} Achieved 保存する達成状態（達成した実績の id と、仲間にしたぬしの累計。数え始める前の保存には累計がない） */

/** 条件の種類 → 満たしたか @type {Readonly<Record<import("../data/achievements.js").Achievement["when"], (events: readonly GameEvent[], records: Records) => boolean>>} */
const CONDITIONS = Object.freeze({
  clear: (events, records) => records.cleared || events.some((e) => e.kind === "defeat" && e.boss),
  topAlly: (_, records) => records.topAlly,
  nushi: (_, records) => records.nushi >= NUSHI_GOAL,
});

/** 個体値ランクが SS の個体がいるか @param {readonly { ivs: import("./stats.js").Stats }[]} members 仲間やストック @returns {boolean} */
export function hasTopAlly(members) {
  return members.some((m) => rankOf(m.ivs) === TOP_ALLY_RANK);
}

/** そのターンに仲間にしたぬしの数 @param {readonly GameEvent[]} events @returns {number} */
export function nushiJoined(events) {
  return events.filter((e) => e.kind === "recruit" && e.nushi).length;
}

/** 仲間にしたぬしの累計の始まり: 保存した累計（なければ・壊れていれば 0）と、ストックにいるぬしの数の多いほう @param {Achieved} saved @param {Records} records @returns {number} */
export function nushiTotal(saved, records) {
  return Math.max(Number.isSafeInteger(saved.nushi) ? saved.nushi ?? 0 : 0, records.nushi);
}

/**
 * 冒険中の判定に使うもの。加わったターンのうちに倒れた仲間と、持ち帰り候補の大ボスも見る。踏破はそのターンの事実で決まるので、ここでは false。
 * @param {import("./reduce.js").GameState} state
 * @param {number} nushi 仲間にしたぬしの累計
 * @returns {Records}
 */
export function recordsInRun(state, nushi) {
  return { cleared: false, topAlly: hasTopAlly([...withBossMate(state).allies, ...lostAllies(state)]), nushi };
}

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
  return { cleared: expeditions.clears.length > 0 || scores.some((s) => s.cleared) || bossesCleared(dex) > 0, topAlly: hasTopAlly(expeditions.stock), nushi: expeditions.stock.filter((m) => m.nushi).length };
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

/** 出発時にストックから連れて行ける数 @param {readonly string[]} done 達成済みの id @returns {number} */
export function departSlots(done) {
  return Math.max(EXPEDITIONS.departSlots, ...ACHIEVEMENTS.filter((a) => done.includes(a.id)).map((a) => a.departSlots ?? 0));
}

/**
 * 保存された値が達成状態の形か。
 * @param {unknown} v
 * @returns {v is Achieved}
 */
export function isAchieved(v) {
  return v !== null && typeof v === "object" && "done" in v && Array.isArray(v.done) && v.done.every((id) => typeof id === "string");
}
