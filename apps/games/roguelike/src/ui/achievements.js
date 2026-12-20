// 実績画面（GD 189 章）: 達成したものは説明と解放内容、まだのものは条件だけを出す。描画のみ。開閉は input/expeditions.js。
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { dungeonById } from "../data/dungeons.js";
import { THEME } from "../data/view.js";
import { line } from "./learn.js";

/**
 * 1 件の表示内容。まだのものに解放内容は入れない（先に明かさない）。
 * @typedef {{ id: string, name: string, done: true, note: string, unlocks: string | null } | { id: string, name: string, done: false, condition: string }} AchievementRow
 */

/**
 * 実績画面に出す内容（定義の順）。DOM を使わない。
 * @param {readonly string[]} done 達成済みの id
 * @param {readonly Readonly<import("../data/achievements.js").Achievement>[]} [list]
 * @returns {AchievementRow[]}
 */
export function achievementRows(done, list = ACHIEVEMENTS) {
  return list.map(({ id, name, note, condition, unlocks, departSlots, fuseUp, stockLevel, reward }) => done.includes(id)
    ? { id, name, done: true, note, unlocks: reward ? reward : unlocks ? dungeonById(unlocks).name : departSlots ? T.departSlots(departSlots) : fuseUp ? T.fuseUp(fuseUp) : stockLevel ? T.stockLevel(stockLevel) : null }
    : { id, name, done: false, condition });
}

/** 実績画面の中身 @param {readonly string[]} done 達成済みの id @returns {HTMLElement[]} */
export function achievementList(done) {
  const rows = achievementRows(done);
  return [line(T.count(rows.filter((r) => r.done).length, rows.length), THEME.accent), ...rows.map((r) => {
    const card = document.createElement("div");
    card.dataset.achievement = r.done ? "done" : "locked";
    Object.assign(card.style, { marginTop: "8px", padding: "8px 10px", border: `1px solid ${r.done ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`, overflowWrap: "anywhere" });
    const name = line(r.done ? T.achieved(r.name) : r.name, r.done ? THEME.accent : THEME.text);
    name.style.fontWeight = "bold";
    card.append(name, ...(r.done
      ? [line(r.note, THEME.text), ...(r.unlocks ? [line(T.unlocks(r.unlocks), THEME.success)] : [])]
      : [line(T.condition(r.condition), THEME.muted)]));
    return card;
  })];
}
