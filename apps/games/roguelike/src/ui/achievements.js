// 実績画面（GD 189 章）: 達成したものは説明と解放内容、まだのものは条件だけを出す。描画のみ。開閉は input/expeditions.js。
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { dungeonById } from "../data/dungeons.js";
import { THEME } from "../data/view.js";
import { line } from "./learn.js";

/** @typedef {Readonly<import("../data/achievements.js").Achievement>} Achievement */
/** @typedef {{ name: string, reward: string | null }} RunAchievementRow */

/** 達成時に出す解放内容 @param {Achievement} a @returns {string | null} */
function rewardOf({ reward, unlocks, departSlots, fuseUp, stockLevel }) {
  if (reward) return reward;
  if (unlocks) return dungeonById(unlocks).name;
  if (departSlots) return T.departSlots(departSlots);
  if (fuseUp) return T.fuseUp(fuseUp);
  return stockLevel ? T.stockLevel(stockLevel) : null;
}

/**
 * 1 件の表示内容。まだのものに解放内容は入れない（先に明かさない）。
 * @typedef {{ id: string, name: string, done: true, note: string, unlocks: string | null } | { id: string, name: string, done: false, condition: string }} AchievementRow
 */

/**
 * 実績画面に出す内容（定義の順）。DOM を使わない。
 * @param {readonly string[]} done 達成済みの id
 * @param {readonly Achievement[]} [list]
 * @returns {AchievementRow[]}
 */
export function achievementRows(done, list = ACHIEVEMENTS) {
  return list.map((a) => done.includes(a.id)
    ? { id: a.id, name: a.name, done: true, note: a.note, unlocks: rewardOf(a) }
    : { id: a.id, name: a.name, done: false, condition: a.condition });
}

/**
 * 終了画面の次に出す実績と解放内容（定義の順）。表示するものがなければ null。
 * @param {readonly string[]} ids 今回の冒険で新しく達成した id
 * @returns {RunAchievementRow[] | null}
 */
export function runAchievementSummary(ids) {
  const rows = ACHIEVEMENTS.filter((a) => ids.includes(a.id)).map((a) => ({
    name: a.name, reward: a.reward || (a.unlocks ? T.dungeonUnlocked(dungeonById(a.unlocks).name) : rewardOf(a)),
  }));
  return rows.length ? rows : null;
}

/** @param {string} name @param {boolean} done @param {HTMLElement[]} details @returns {HTMLElement} */
function achievementCard(name, done, details) {
  const card = document.createElement("div");
  card.dataset.achievement = done ? "done" : "locked";
  Object.assign(card.style, { marginTop: "8px", padding: "8px 10px", border: `1px solid ${done ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`, overflowWrap: "anywhere" });
  const heading = line(done ? T.achieved(name) : name, done ? THEME.accent : THEME.text);
  heading.style.fontWeight = "bold";
  card.append(heading, ...details);
  return card;
}

/** 今回の実績のカード @param {readonly RunAchievementRow[]} rows @returns {HTMLElement[]} */
export function runAchievementCards(rows) {
  return rows.map(({ name, reward }) => achievementCard(name, true, reward ? [line(reward, THEME.success)] : []));
}

/** 実績画面の中身 @param {readonly string[]} done 達成済みの id @returns {HTMLElement[]} */
export function achievementList(done) {
  const rows = achievementRows(done);
  return [line(T.count(rows.filter((r) => r.done).length, rows.length), THEME.accent), ...rows.map((r) => achievementCard(r.name, r.done, r.done
    ? [line(r.note, THEME.text), ...(r.unlocks ? [line(T.unlocks(r.unlocks), THEME.success)] : [])]
    : [line(T.condition(r.condition), THEME.muted)]))];
}
