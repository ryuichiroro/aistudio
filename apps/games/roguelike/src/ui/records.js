// 記録画面の中身（GD 12.2・189・261 章）: ハイスコアと、クリアとゲームオーバーを新しい順に並べた冒険の記録。見た目は ending.css。描画のみ。
import { bossesCleared } from "../core/expeditions.js";
import { BOSS_CHOICES } from "../data/bosses.js";
import { dungeonById } from "../data/dungeons.js";
import { END_TEXT, RUN_TEXT } from "../data/ending.js";
import { EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { ITEMS } from "../data/items.js";
import { speciesById } from "../data/monsters.js";
import { FLOORS } from "../data/rules.js";
import { TEXT, THEME } from "../data/view.js";
import { createFinalCards, createFinalRow, part } from "./final-cards.js";
import { line } from "./learn.js";
import { phrases, setPhrases } from "./phrase.js";

/** @typedef {{ dungeon?: import("../data/dungeons.js").DungeonId }} InDungeon ダンジョンの種類。記録し始める前のものにはなく、通常として出す */
/** @typedef {import("../core/expeditions.js").ClearEntry & InDungeon} ClearRecord */
/** @typedef {import("../core/defeats.js").DefeatEntry} DefeatRecord */
/** @typedef {import("../core/highscores.js").ScoreEntry & InDungeon} ScoreRecord */
/** @typedef {{ won: true, record: ClearRecord } | { won: false, record: DefeatRecord }} RunRecord */

/** @param {string[]} ids @returns {string} */
const gearNames = (ids) => ids.map((id) => ITEMS.find((item) => item.id === id)?.name ?? id).join("・") || T.none;

/** 倒した大ボスの行 @param {ClearRecord} record @returns {string} */
export const bossLine = (record) => T.defeated(record.boss ? speciesById(record.boss).name : T.unnamedBoss);

/** ハイスコアの行（ダンジョンの種類つき） @param {readonly ScoreRecord[]} scores @returns {string[]} */
export function scoreRows(scores) {
  return scores.length > 0 ? scores.map((e, i) => `${TEXT.highScoreRow(i, e)}  ${dungeonById(e.dungeon).name}`) : [TEXT.noHighScores];
}

/**
 * ハイスコアの一覧。
 * @param {readonly ScoreRecord[]} scores @param {number} [rank] 今回の記録の順位（0 始まり。なければ −1）。その行だけに印と「今回」を付ける
 * @returns {HTMLElement}
 */
export function scoreList(scores, rank = -1) {
  const el = part("score-list");
  el.append(...scoreRows(scores).map((text, i) => {
    const now = i === rank && scores.length > 0;
    const row = setPhrases(part("score-row"), now ? "" : text);
    if (now) {
      row.dataset.now = "";
      row.append(part("score-mark", END_TEXT.nowMark, "span"), phrases(text), part("score-now", END_TEXT.now, "span"));
    }
    return row;
  }));
  return el;
}

/** クリアとゲームオーバーを、新しい順の 1 つの並びにする @param {readonly ClearRecord[]} clears @param {readonly DefeatRecord[]} defeats @returns {RunRecord[]} */
export function runRecords(clears, defeats) {
  return [...clears.map((record) => /** @type {RunRecord} */ ({ won: true, record })), ...defeats.map((record) => /** @type {RunRecord} */ ({ won: false, record }))].sort((a, b) => b.record.at - a.record.at);
}

/** 閉じた行に出す文: 札・日時・ダンジョンの種類・階・Lv（クリアはいつも最後の階） @param {RunRecord} run @returns {string[]} */
export function runHeading({ won, record }) {
  return [won ? RUN_TEXT.won : RUN_TEXT.lost, new Date(record.at).toLocaleString("ja-JP"), dungeonById(record.dungeon).name, RUN_TEXT.floor(won ? FLOORS.last : record.floor), END_TEXT.level(record.level)];
}

/** 開いた中身。最終パーティーのない前のクリア記録は、残っている名前と装備だけ @param {RunRecord} run @returns {HTMLElement[]} */
export function runDetails({ won, record }) {
  const texts = [...(won ? [bossLine(record)] : [RUN_TEXT.score(record.score)]), RUN_TEXT.result(record.turns, record.seed), ...(record.time === null ? [] : [T.duration(TEXT.playTime(record.time))])];
  if (won && !record.final) {
    texts.push(T.companions(record.party.map((ally) => ally.name).join("・") || T.none), T.equipment(gearNames(record.equipment)),
      ...record.party.filter((member) => member.equipment.length).map((member) => `${member.name}　${T.equipment(gearNames(member.equipment))}`));
  }
  return [...(record.final ? [createFinalCards(record.final, { skills: true })] : []), ...texts.map((text) => line(text, THEME.text))];
}

/** 1 件の行。カードは、はじめて開いたときに作る @param {RunRecord} run @returns {HTMLElement} */
function runEntry(run) {
  const entry = /** @type {HTMLDetailsElement} */ (part("run-entry", "", "details"));
  const summary = part("run-head", "", "summary");
  summary.dataset.choiceSound = "cursor";
  const [tag, at, dungeon, ...rest] = runHeading(run);
  const badge = part("run-tag", tag, "span");
  badge.dataset.won = String(run.won);
  summary.append(badge, part("run-at", at, "span"), part("run-place", [dungeon, ...rest].join("　"), "span"), ...(run.record.final ? [createFinalRow(run.record.final)] : []));
  const body = part("run-body");
  entry.append(summary, body);
  let made = false;
  entry.addEventListener("toggle", () => {
    if (made || !entry.open) return;
    made = true;
    body.append(...runDetails(run));
  });
  return entry;
}

/** @param {string} text @returns {HTMLElement} */
export const recordHeading = (text) => part("end-heading", text, "h3");

/**
 * 記録画面の中身: ハイスコア、冒険の記録の順。
 * @param {readonly ScoreRecord[]} scores @param {readonly ClearRecord[]} clears @param {readonly DefeatRecord[]} defeats @param {import("../core/dex.js").Dex} dex
 * @returns {HTMLElement[]}
 */
export function recordList(scores, clears, defeats, dex) {
  const runs = runRecords(clears, defeats);
  return [recordHeading(TEXT.highScoresTitle), scoreList(scores), recordHeading(RUN_TEXT.title), line(T.bossCount(bossesCleared(dex), BOSS_CHOICES.length), THEME.muted),
    ...(runs.length ? runs.map(runEntry) : [line(RUN_TEXT.none, THEME.muted)])];
}
