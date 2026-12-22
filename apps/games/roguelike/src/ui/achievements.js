// 実績画面（GD 189 章）: 達成したものは説明と解放内容、まだのものは条件だけを出す。描画のみ。開閉は input/expeditions.js。
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT as T, ALLY_ORDER_ID } from "../data/achievements.js";
import { dungeonById } from "../data/dungeons.js";
import { TEXT, THEME } from "../data/view.js";
import { isPassive } from "../core/achievements.js";
import { overlayButton } from "./ally-compare.js";
import { line } from "./learn.js";

/** @typedef {Readonly<import("../data/achievements.js").Achievement>} Achievement */
/** @typedef {{ name: string, reward: string | null }} RunAchievementRow */

/** 達成時に出す解放内容 @param {Achievement} a @returns {string | null} */
function rewardOf({ reward, unlocks, departSlots, fuseUp, stockLevel, heroTitle }) {
  if (reward) return reward;
  if (heroTitle) return T.heroTitle(heroTitle);
  if (unlocks) return T.dungeon(dungeonById(unlocks).name, dungeonById(unlocks).note);
  if (departSlots) return T.departSlots(departSlots);
  if (fuseUp) return T.fuseUp(fuseUp);
  return stockLevel ? T.stockLevel(stockLevel) : null;
}

/** 解放内容の種類 @param {Achievement} a @returns {keyof typeof T.kinds} */
function kindOf(a) {
  if (a.unlocks) return "dungeon";
  if (a.when === "bossKinds") return "monster";
  if (a.id === ALLY_ORDER_ID) return "feature";
  return isPassive(a) ? "passive" : "title";
}

/** 種類の見出しを付けた解放内容 @param {Achievement} a @returns {string | null} */
function labeled(a) {
  const text = rewardOf(a);
  return text ? T.reward(T.kinds[kindOf(a)], text) : null;
}

/**
 * 解放済みの効果を種類ごとにまとめる（ないものは出さない）。on は効いているか（選べないものは null）。DOM を使わない。
 * @param {readonly string[]} done 達成済みの id
 * @param {readonly string[]} [off] OFF にした id
 * @returns {{ kind: string, items: { id: string, text: string, on: boolean | null }[] }[]}
 */
export function unlockedPerks(done, off = []) {
  const got = ACHIEVEMENTS.filter((a) => done.includes(a.id));
  return /** @type {(keyof typeof T.kinds)[]} */ (Object.keys(T.kinds)).map((kind) => ({
    kind: T.kinds[kind],
    items: got.filter((a) => kindOf(a) === kind).flatMap((a) => {
      const text = rewardOf(a);
      return text ? [{ id: a.id, text, on: isPassive(a) ? !off.includes(a.id) : null }] : [];
    }),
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
 * 達成した瞬間のバナーに出す 1 件（GD 197 章）。盤面を隠さないよう、ダンジョンは名前だけにする。知らない id なら null。
 * @param {string} id @returns {RunAchievementRow | null}
 */
export function cheerRow(id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return null;
  return { name: a.name, reward: a.unlocks ? T.reward(T.kinds.dungeon, T.cheerDungeon(dungeonById(a.unlocks).name)) : labeled(a) };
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
  const heading = line(done ? T.achieved(name) : name, done ? THEME.accent : THEME.muted);
  heading.style.fontWeight = "bold";
  card.append(heading, ...details);
  return card;
}

/** 今回の実績のカード @param {readonly RunAchievementRow[]} rows @returns {HTMLElement[]} */
export function runAchievementCards(rows) {
  return rows.map(({ name, reward }) => achievementCard(name, true, reward ? [line(reward, THEME.success)] : []));
}

/** 効果 1 件の行。選べるものには ON / OFF のボタンを付ける @param {{ id: string, text: string, on: boolean | null }} perk @param {(id: string) => void} onToggle @returns {HTMLElement} */
function perkRow({ id, text, on }, onToggle) {
  const label = line(T.perk(text), on === false ? THEME.muted : THEME.text);
  if (on === null) return label;
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" });
  label.style.flex = "1";
  const b = overlayButton(TEXT.onOff(on), () => onToggle(id));
  b.dataset.perk = id;
  b.dataset.choiceSound = "cursor";
  b.setAttribute("aria-pressed", String(on));
  b.setAttribute("aria-label", text);
  Object.assign(b.style, { flex: "none", minWidth: "4.5em", minHeight: "44px", color: on ? THEME.success : THEME.muted, borderColor: on ? THEME.success : THEME.border });
  row.append(label, b);
  return row;
}

/** 解放済みの効果の枠（なければ空） @param {readonly string[]} done 達成済みの id @param {readonly string[]} off @param {(id: string) => void} onToggle @returns {HTMLElement[]} */
function perkBox(done, off, onToggle) {
  const perks = unlockedPerks(done, off);
  if (!perks.length) return [];
  const box = document.createElement("section");
  Object.assign(box.style, { marginTop: "8px", padding: "8px 10px", border: `1px solid ${THEME.success}`, borderRadius: `${THEME.radius}px`, overflowWrap: "anywhere" });
  const heading = line(T.perksTitle, THEME.success);
  heading.style.fontWeight = "bold";
  const note = perks.some((g) => g.items.some((p) => p.on !== null)) ? [line(T.perksNote, THEME.muted)] : [];
  box.append(heading, ...note, ...perks.flatMap(({ kind, items }) => [line(kind, THEME.muted), ...items.map((p) => perkRow(p, onToggle))]));
  return [box];
}

/** 実績画面の中身 @param {readonly string[]} done 達成済みの id @param {readonly string[]} off 効果を OFF にした id @param {(id: string) => void} onToggle 効果の ON / OFF を押した @returns {HTMLElement[]} */
export function achievementList(done, off, onToggle) {
  const rows = achievementRows(done);
  return [line(T.count(rows.filter((r) => r.done).length, rows.length), THEME.accent), ...perkBox(done, off, onToggle), ...rows.map((r) => achievementCard(r.name, r.done, r.done
    ? [line(r.note, THEME.text), ...(r.unlocks ? [line(r.unlocks, THEME.success)] : [])]
    : [line(T.condition(r.condition), THEME.muted)]))];
}
