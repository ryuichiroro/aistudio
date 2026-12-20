// 記録画面の中身（GD 12.2・189 章）: ハイスコアとクリア記録。描画のみ。
import { bossesCleared } from "../core/expeditions.js";
import { BOSS_CHOICES } from "../data/bosses.js";
import { dungeonById } from "../data/dungeons.js";
import { EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { ITEMS } from "../data/items.js";
import { speciesById } from "../data/monsters.js";
import { TEXT, THEME } from "../data/view.js";
import { line } from "./learn.js";

/** @typedef {{ dungeon?: import("../data/dungeons.js").DungeonId }} InDungeon ダンジョンの種類。記録し始める前のものにはなく、通常として出す */
/** @typedef {import("../core/expeditions.js").ClearEntry & InDungeon} ClearRecord */
/** @typedef {import("../core/highscores.js").ScoreEntry & InDungeon} ScoreRecord */

/** @param {string[]} ids @returns {string} */
const gearNames = (ids) => ids.map((id) => ITEMS.find((item) => item.id === id)?.name ?? id).join("・") || T.none;

/** @param {ClearRecord} record @returns {string[]} 今回のクリア画面に付け足す行 */
export function clearSummary(record) {
  return [T.defeated(record.boss ? speciesById(record.boss).name : T.unnamedBoss),
    T.companions(record.party.map((ally) => ally.name).join("・") || T.none), T.equipment(gearNames(record.equipment))];
}

/** ハイスコアの行（ダンジョンの種類つき） @param {readonly ScoreRecord[]} scores @returns {string[]} */
export function scoreRows(scores) {
  return scores.length > 0 ? scores.map((e, i) => `${TEXT.highScoreRow(i, e)}  ${dungeonById(e.dungeon).name}`) : [TEXT.noHighScores];
}

/** クリア記録の見出し: 日時・ダンジョンの種類・倒した大ボス @param {ClearRecord} record @returns {string} */
export function clearHeading(record) {
  return [new Date(record.at).toLocaleString("ja-JP"), dungeonById(record.dungeon).name, clearSummary(record)[0]].join("　");
}

/** @param {ClearRecord} record @returns {HTMLElement} */
function historyEntry(record) {
  const entry = document.createElement("details");
  const summary = document.createElement("summary");
  summary.dataset.choiceSound = "cursor";
  summary.textContent = clearHeading(record);
  summary.style.cursor = "pointer";
  const rows = [T.result(record.level, record.turns, record.seed),
    ...(record.time === null ? [] : [T.duration(TEXT.playTime(record.time))]), ...clearSummary(record).slice(1),
    ...record.party.filter((member) => member.equipment.length).map((member) => `${member.name}　${T.equipment(gearNames(member.equipment))}`),
  ];
  entry.append(summary, ...rows.map((text) => line(text, THEME.muted)));
  Object.assign(entry.style, { padding: "8px", borderBottom: `1px solid ${THEME.border}`, overflowWrap: "anywhere" });
  return entry;
}

/** @param {string} text @returns {HTMLElement} */
function heading(text) {
  const el = document.createElement("h3");
  el.textContent = text;
  Object.assign(el.style, { margin: "14px 0 4px", fontSize: "1em", color: THEME.accent });
  return el;
}

/**
 * 記録画面の中身: ハイスコア、クリア記録の順。
 * @param {readonly ScoreRecord[]} scores @param {readonly ClearRecord[]} clears @param {import("../core/dex.js").Dex} dex
 * @returns {HTMLElement[]}
 */
export function recordList(scores, clears, dex) {
  return [heading(TEXT.highScoresTitle), ...scoreRows(scores).map((text) => {
    const row = line(text, scores.length ? THEME.text : THEME.muted);
    Object.assign(row.style, { whiteSpace: "pre-wrap", padding: "2px 0 2px 2em", textIndent: "-2em", overflowWrap: "anywhere" }); // 折り返した行は順位の分だけ下げる
    return row;
  }), heading(T.history), line(T.bossCount(bossesCleared(dex), BOSS_CHOICES.length), THEME.muted),
  ...(clears.length ? clears.map(historyEntry) : [line(T.noClears, THEME.muted)])];
}
