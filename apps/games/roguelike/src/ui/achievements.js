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
  if (unlocks) return T.dungeon(dungeonById(unlocks).name, dungeonById(unlocks).note);
  if (departSlots) return T.departSlots(departSlots);
  if (fuseUp) return T.fuseUp(fuseUp);
  return stockLevel ? T.stockLevel(stockLevel) : null;
}

/** 解放内容の種類: ダンジョン、効果のあるもの（パッシブ）、残りは称号 @param {Achievement} a @returns {keyof typeof T.kinds} */
function kindOf({ unlocks, departSlots, allyRate, fuseUp, stockLevel }) {
  if (unlocks) return "dungeon";
  return departSlots || allyRate || fuseUp || stockLevel ? "passive" : "title";
}

/** 種類の見出しを付けた解放内容 @param {Achievement} a @returns {string | null} */
function labeled(a) {
  const text = rewardOf(a);
  return text ? T.reward(T.kinds[kindOf(a)], text) : null;
}

/**
 * 解放済みの効果を種類ごとにまとめる（ないものは出さない）。合成の上がり幅は合計を 1 行で出す。DOM を使わない。
 * @param {readonly string[]} done 達成済みの id
 * @returns {{ kind: string, items: string[] }[]}
 */
export function unlockedPerks(done) {
  const got = ACHIEVEMENTS.filter((a) => done.includes(a.id));
  const fuseUp = got.reduce((n, a) => n + (a.fuseUp ?? 0), 0);
  const firstFuse = got.find((a) => a.fuseUp);
  /** @param {Achievement} a @returns {string | null} */
  const textOf = (a) => (!a.fuseUp ? rewardOf(a) : a === firstFuse ? T.fuseUp(fuseUp) : null);
  return /** @type {(keyof typeof T.kinds)[]} */ (Object.keys(T.kinds)).map((kind) => ({
    kind: T.kinds[kind], items: got.filter((a) => kindOf(a) === kind).flatMap((a) => textOf(a) ?? []),
  })).filter((g) => g.items.length > 0);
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
    ? { id: a.id, name: a.name, done: true, note: a.note, unlocks: labeled(a) }
    : { id: a.id, name: a.name, done: false, condition: a.condition });
}

/**
 * 終了画面の次に出す実績と解放内容（定義の順）。表示するものがなければ null。
 * @param {readonly string[]} ids 今回の冒険で新しく達成した id
 * @returns {RunAchievementRow[] | null}
 */
export function runAchievementSummary(ids) {
  const rows = ACHIEVEMENTS.filter((a) => ids.includes(a.id)).map((a) => ({
    name: a.name, reward: labeled(a),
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

/** 解放済みの効果の枠（なければ空） @param {readonly string[]} done 達成済みの id @returns {HTMLElement[]} */
function perkBox(done) {
  const perks = unlockedPerks(done);
  if (!perks.length) return [];
  const box = document.createElement("section");
  Object.assign(box.style, { marginTop: "8px", padding: "8px 10px", border: `1px solid ${THEME.success}`, borderRadius: `${THEME.radius}px`, overflowWrap: "anywhere" });
  const heading = line(T.perksTitle, THEME.success);
  heading.style.fontWeight = "bold";
  box.append(heading, ...perks.flatMap(({ kind, items }) => [line(kind, THEME.muted), ...items.map((text) => line(T.perk(text), THEME.text))]));
  return [box];
}

/** 実績画面の中身 @param {readonly string[]} done 達成済みの id @returns {HTMLElement[]} */
export function achievementList(done) {
  const rows = achievementRows(done);
  return [line(T.count(rows.filter((r) => r.done).length, rows.length), THEME.accent), ...perkBox(done), ...rows.map((r) => achievementCard(r.name, r.done, r.done
    ? [line(r.note, THEME.text), ...(r.unlocks ? [line(r.unlocks, THEME.success)] : [])]
    : [line(T.condition(r.condition), THEME.muted)]))];
}
