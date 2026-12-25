// 実績の表示内容（GD 189・239・259 章。DOM を使わない計算）と、終了後の「今回獲得した実績」のカード。実績画面の部品は ui/achievement-view.js。
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT as T } from "../data/achievements.js";
import { ACHIEVEMENT_CHAINS, CHAIN_TEXT } from "../data/achievement-chains.js";
import { dungeonById } from "../data/dungeons.js";
import { THEME } from "../data/view.js";
import { isPassive } from "../core/achievements.js";
import { titleOf } from "../core/hero-title.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { line } from "./learn.js";
import { createTitleBadge, createWearButton } from "./title-badge.js";
import { tierBadge } from "./tier-badge.js";

/** @typedef {Readonly<import("../data/achievements.js").Achievement>} Achievement */
/** @typedef {import("../core/hero-title.js").HeroTitle} HeroTitle */
/** tier は段階、title はもらった称号（どちらも、なければ項目もない） @typedef {{ name: string, tier?: Achievement["tier"], reward: string | null, title?: HeroTitle }} RunAchievementRow */
/** @typedef {ReturnType<ReturnType<typeof import("../input/achievements.js").createAchievements>["titles"]>} Titles */

/** 達成時に出す解放内容 @param {Achievement} a @returns {string | null} */
function rewardOf({ reward, unlocks, departSlots, fuseUp, stockLevel, heroTitle }) {
  if (reward) return heroTitle ? T.rewards(reward, T.heroTitle(heroTitle)) : reward;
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
  if (a.feature) return "feature";
  return isPassive(a) ? "passive" : "title";
}

/** 種類の見出しを付けた解放内容 @param {Achievement} a @returns {string | null} */
function labeled(a) {
  const text = rewardOf(a);
  return text ? T.reward(T.kinds[kindOf(a)], text) : null;
}

/** 一覧の行に出す、ごほうびの名前 @typedef {{ kind: keyof typeof T.gifts, text: string }} Gift */

/** ごほうびの名前（2 つあれば、解放・効果のあとに称号） @param {Achievement} a @returns {Gift[]} */
function giftsOf(a) {
  /** @type {Gift[]} */
  const gifts = [];
  if (a.unlocks) gifts.push({ kind: "dungeon", text: T.gifts.dungeon(dungeonById(a.unlocks).name) });
  if (a.when === "bossKinds") gifts.push({ kind: "monster", text: T.gifts.monster(a.goal ?? 0) });
  if (a.passive) gifts.push({ kind: "passive", text: T.gifts.passive(a.passive.name) });
  if (a.feature && !a.featureName && a.reward) gifts.push({ kind: "feature", text: a.reward });
  if (a.featureName) gifts.push({ kind: "feature", text: T.gifts.feature(a.featureName) });
  if (a.heroTitle) gifts.push({ kind: "title", text: T.gifts.title(a.heroTitle) });
  if (a.allyTitle) gifts.push({ kind: "title", text: T.allyTitle(a.allyTitle) });
  return gifts;
}

/** パッシブの数字 @param {Achievement} a @returns {string} */
function passiveValue({ allyRate, departSlots, fuseUp, stockLevel, supportRate }) {
  const { passiveValues: v } = T;
  if (allyRate) return v.allyRate(allyRate);
  if (departSlots) return v.departSlots(departSlots);
  if (fuseUp) return v.fuseUp(fuseUp);
  if (supportRate) return v.supportRate(supportRate);
  return stockLevel ? v.stockLevel(stockLevel) : "";
}

/**
 * 達成済みのパッシブ（定義の順）。on は効いているか。
 * @param {readonly string[]} done 達成済みの id @param {readonly string[]} [off] OFF にした id
 * @returns {{ id: string, name: string, brief: string, value: string, on: boolean }[]}
 */
export function passiveRows(done, off = []) {
  return ACHIEVEMENTS.flatMap((a) => (a.passive && done.includes(a.id) ? [{ id: a.id, ...a.passive, value: passiveValue(a), on: !off.includes(a.id) }] : []));
}

/** 段階があるときだけ入れる項目 @param {Achievement} a @returns {{ tier?: Achievement["tier"] }} */
const tierOf = ({ tier }) => (tier ? { tier } : {});

/**
 * 1 件の表示内容。まだのものに解放内容は入れない（先に明かさない）。
 * @typedef {{ id: string, name: string, tier?: Achievement["tier"], done: true, note: string, unlocks: string | null } | { id: string, name: string, tier?: Achievement["tier"], done: false, condition: string }} AchievementRow
 */

/**
 * 実績画面に出す内容（定義の順）。DOM を使わない。
 * @param {readonly string[]} done 達成済みの id
 * @param {readonly Achievement[]} [list]
 * @returns {AchievementRow[]}
 */
export function achievementRows(done, list = ACHIEVEMENTS) {
  return list.map((a) => done.includes(a.id)
    ? { id: a.id, name: a.name, ...tierOf(a), done: true, note: a.note, unlocks: labeled(a) }
    : { id: a.id, name: a.name, ...tierOf(a), done: false, condition: a.condition });
}

/** 一覧の 1 件。gifts はごほうびの名前（明かさないなら null）、full は開いたときの全文（上から） @typedef {{ id: string, name: string, tier?: Achievement["tier"], done: boolean, brief: string, gifts: Gift[] | null, full: { note?: string, condition: string, reward?: string }, steps?: undefined }} ListRow */
/** 続きものの組の 1 行（GD 259 章）。done は全部の段が済んだか、got は達成した段の数、brief は次の条件（全部済んだら空）、steps は全部の段 @typedef {{ id: string, name: string, done: boolean, brief: string, gifts: null, got: number, steps: ListRow[] }} ChainRow */

/** 続きものを 1 行にまとめる @param {Readonly<import("../data/achievement-chains.js").AchievementChain>} chain @param {readonly ListRow[]} rows 全部の実績 @returns {ChainRow} */
function chainRow({ id, name, steps: ids }, rows) {
  const steps = ids.flatMap((step) => rows.filter((r) => r.id === step));
  const next = steps.find((r) => !r.done);
  return { id, name, done: !next, brief: next ? CHAIN_TEXT.next(next.brief) : "", gifts: null, got: steps.filter((r) => r.done).length, steps };
}

/** 達成の数（続きものも 1 段を 1 個と数える） @param {readonly string[]} done 達成済みの id @returns {{ got: number, left: number, all: number }} */
export function achievementCount(done) {
  const all = ACHIEVEMENTS.length, got = ACHIEVEMENTS.filter((a) => done.includes(a.id)).length;
  return { got, left: all - got, all };
}

/**
 * 一覧に出す内容: まだのものが先、達成済みがあと。それぞれの中は定義の順で、空の組は入れない。
 * 続きものは、最初の段の場所に 1 行で出す（1 段でもまだなら、まだの側）。
 * @param {readonly string[]} done 達成済みの id
 * @returns {{ done: boolean, title: string, rows: (ListRow | ChainRow)[] }[]}
 */
export function achievementGroups(done) {
  /** @type {ListRow[]} */
  const all = achievementRows(done).map((row, i) => {
    const a = ACHIEVEMENTS[i];
    return { id: a.id, name: a.name, ...tierOf(a), done: row.done, brief: a.brief, gifts: row.done ? giftsOf(a) : null,
      full: { ...(row.done ? { note: row.note } : {}), condition: T.condition(a.condition), ...(row.done && row.unlocks ? { reward: row.unlocks } : {}) } };
  });
  const rows = all.flatMap(/** @returns {(ListRow | ChainRow)[]} */ (row) => {
    const chain = ACHIEVEMENT_CHAINS.find((c) => c.steps.includes(row.id));
    if (!chain) return [row];
    return chain.steps[0] === row.id ? [chainRow(chain, all)] : [];
  });
  return [{ done: false, title: T.left(achievementCount(done).left), rows: rows.filter((r) => !r.done) }, { done: true, title: T.doneTitle, rows: rows.filter((r) => r.done) }].filter((g) => g.rows.length > 0);
}

/**
 * 達成した瞬間のバナーに出す 1 件（GD 197 章）。盤面を隠さないよう、ダンジョンは名前だけ、称号は札で出すので文から外す。知らない id なら null。
 * @param {string} id @returns {RunAchievementRow | null}
 */
export function cheerRow(id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return null;
  const title = titleOf(id);
  if (title) return { name: a.name, ...tierOf(a), reward: a.reward ? T.reward(T.kinds[kindOf(a)], a.reward) : null, title };
  return { name: a.name, ...tierOf(a), reward: a.unlocks ? T.reward(T.kinds.dungeon, T.cheerDungeon(dungeonById(a.unlocks).name)) : labeled(a) };
}

/**
 * 終了画面の次に出す実績と解放内容（定義の順）。表示するものがなければ null。
 * @param {readonly string[]} ids 今回の冒険で新しく達成した id
 * @returns {RunAchievementRow[] | null}
 */
export function runAchievementSummary(ids) {
  const rows = ACHIEVEMENTS.filter((a) => ids.includes(a.id)).map((a) => {
    const title = titleOf(a.id);
    return { name: a.name, ...tierOf(a), reward: labeled(a), ...(title ? { title } : {}) };
  });
  return rows.length ? rows : null;
}

/** @param {{ name: string, tier?: Achievement["tier"] }} row @param {boolean} done @param {HTMLElement[]} details @returns {HTMLElement} */
function achievementCard({ name, tier }, done, details) {
  const card = document.createElement("div");
  card.dataset.achievement = done ? "done" : "locked";
  Object.assign(card.style, { marginTop: "8px", padding: "8px 10px", border: `1px solid ${done ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`, overflowWrap: "anywhere" });
  const heading = line(done ? T.achieved(name) : name, done ? THEME.accent : THEME.muted);
  heading.style.fontWeight = "bold";
  heading.append(...tierBadge(tier));
  card.append(heading, ...details);
  return card;
}

/** 称号の札と、名乗るボタン（名乗っていれば「名乗り中」）の行 @param {HeroTitle} title @param {boolean} worn @param {(id: string) => void} onWear @returns {HTMLElement} */
function wearRow(title, worn, onWear) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px 12px", marginTop: "6px" });
  row.append(createTitleBadge(title.title), worn ? line(HERO_TITLE_TEXT.worn, THEME.success) : createWearButton(title.title, () => onWear(title.id)));
  return row;
}

/** 今回の実績のカード @param {readonly RunAchievementRow[]} rows @param {HeroTitle | null} worn 名乗っている称号 @param {(id: string) => void} onWear @returns {HTMLElement[]} */
export function runAchievementCards(rows, worn, onWear) {
  return rows.map(({ reward, title, ...row }) => achievementCard(row, true, [...(reward ? [line(reward, THEME.success)] : []), ...(title ? [wearRow(title, title.id === worn?.id, onWear)] : [])]));
}
