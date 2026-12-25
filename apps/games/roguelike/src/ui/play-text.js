// レベルアップ・スキルの入れ替え・アイテムの確認に出す中身（GD 35 章）。DOM を使わない。
import { ALLOT, ALLOT_TEXT } from "../data/allot.js";
import { EQUIP_SLOTS, STAT_KEYS } from "../data/rules.js";
import { MESSAGES, STAT_NAMES } from "../data/messages.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { TEXT } from "../data/view.js";
import { skillById } from "../data/skills.js";
import { skillDesc } from "../data/skill-desc.js";
import { allyForm } from "../data/skill-roles.js";
import { HERO_SYNERGY, SYNERGY_TEXT } from "../data/hero-synergy.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { itemById } from "../data/items.js";
import { itemAt } from "../core/items.js";
import { monsterName } from "../core/monster.js";
import { heroName } from "../core/hero-name.js";
import { PASSIVE_FINDS } from "../data/passives.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {Extract<GameEvent, { kind: "levelUp" }>} LevelUpEvent */
/** @typedef {{ from: number, to: number, stats: import("./stat-changes.js").StatChange[], points: string }} LevelUpView 上がる前と後の Lv、上がった能力、もらった能力ポイントの行 */

/**
 * @param {readonly GameEvent[]} events
 * @param {"player" | number} unit
 * @returns {LevelUpEvent[]}
 */
function levelUps(events, unit) {
  return events.flatMap((e) => (e.kind === "levelUp" && e.unit === unit ? [e] : []));
}

/**
 * 主人公のレベルアップの画面の中身。一度に 2 つ以上上がったら、最初の前と最後の後でまとめる。上がっていなければ null。
 * @param {readonly GameEvent[]} events
 * @returns {LevelUpView | null}
 */
export function levelUpView(events) {
  const ups = levelUps(events, "player");
  if (ups.length === 0) return null;
  const first = ups[0];
  const last = ups[ups.length - 1];
  return {
    from: first.level - 1, to: last.level,
    stats: STAT_KEYS.filter((k) => last.after[k] > first.before[k]).map((k) => ({ label: STAT_NAMES[k], before: first.before[k], after: last.after[k] })),
    points: ALLOT_TEXT.gained(ups.length * ALLOT.perLevel),
  };
}

/**
 * 選ぶ画面に 1 行で出す、増えた分だけの能力（GD 241 章）。変わらない能力は入れない。
 * @param {LevelUpView["stats"]} stats
 * @returns {{ label: string, gain: string }[]}
 */
export function gainParts(stats) {
  return stats.filter((s) => s.after > s.before).map((s) => ({
    label: s.label === STAT_NAMES.hp ? CARD_TEXT.statLabels.hp : s.label, gain: T.gain(s.after - s.before),
  }));
}

/**
 * 1 手のあとに、選ぶ画面の上に出しておく能力の変化（GD 35.1）。選ぶものがないとき（札で知らせる）と、上がった分を 1 つ選んだあとは null。
 * @param {LevelUpView | null} shown 今のもの
 * @param {GameState} prev
 * @param {GameState} next
 * @returns {LevelUpView | null}
 */
export function levelUpShown(shown, prev, next) {
  if (!next.levelChoice) return null;
  const gained = levelUpView(next.events);
  if (gained) return gained;
  return prev.levelChoice === next.levelChoice || prev.levelChoice?.level === PASSIVE_FINDS.level ? shown : null; // 授けの石の選択が先なら、そのあとの選択まで残す
}

/** @typedef {{ id: number | "player", name: string, from: number, to: number, stats: { label: string, before: number, after: number }[], learned: string[], points?: string }} AllyLevelView 仲間 1 体（主人公は "player"）のレベルアップ。points はもらった能力ポイントの行、stats は全部の能力（上がらなかったものも）、learned は覚えたスキルの名前 */

/**
 * このターンにレベルが上がった仲間の、能力の前と後（GD 81 章。2 つ以上上がったら 1 つにまとめる）。仲間の並び順。
 * @param {Pick<GameState, "events" | "allies">} state
 * @returns {AllyLevelView[]}
 */
export function allyLevelViews(state) {
  return state.allies.flatMap((a) => {
    const ups = levelUps(state.events, a.id);
    if (ups.length === 0) return [];
    const last = ups[ups.length - 1];
    return [{
      id: a.id, name: monsterName(a), from: ups[0].level - 1, to: last.level,
      stats: STAT_KEYS.map((k) => ({ label: STAT_NAMES[k], before: ups[0].before[k], after: last.after[k] })),
      learned: ups.flatMap((u) => (u.learned ? [skillById(u.learned).name] : [])),
    }];
  });
}

/**
 * 盤面に出す札（GD 81 章）: 選ぶもののない主人公のレベルアップ（GD 35.1）と、仲間のレベルアップ。
 * @param {Pick<GameState, "events" | "allies" | "levelChoice" | "player">} state
 * @returns {AllyLevelView[]}
 */
export function levelCards(state) {
  const hero = state.levelChoice ? null : levelUpView(state.events);
  return [...(hero ? [/** @type {AllyLevelView} */ ({ id: "player", name: heroName(state), learned: [], ...hero })] : []), ...allyLevelViews(state)];
}

/**
 * 仲間 id のカードに短く出すレベルアップの文（上がっていなければ null）。
 * @param {readonly GameEvent[]} events
 * @param {number} id
 * @returns {string | null}
 */
export function allyNews(events, id) {
  const ups = levelUps(events, id);
  if (ups.length === 0) return null;
  const last = ups[ups.length - 1];
  return T.allyNews(last.level, MESSAGES.statGains(ups[0].before, last.after));
}

/**
 * スキルの中身の行: 効果・範囲・威力・クールタイム（スキルの入れ替え画面）。
 * @param {string} id
 * @param {boolean} hero 主人公が使うか（仲間とは届き方が違うものがある）
 * @returns {{ name: string, lines: string[] }}
 */
export function skillFacts(id, hero) {
  const s = hero ? skillById(id) : allyForm(skillById(id));
  if (s.art) return { name: s.name, lines: [s.desc] }; // 大技は、全文だけで分かるようにする（GD 249.5）
  const note = hero ? HERO_SYNERGY[id]?.note : undefined;
  return { name: s.name, lines: [skillDesc(s), T.range(T.ranges[s.kind](s.range ?? 1, hero)), T.power(powerText(s)), T.cooldown(s.cooldown), ...(note ? [SYNERGY_TEXT.note(note)] : [])] };
}

/**
 * @param {Readonly<import("../data/skills.js").Skill>} s
 * @returns {string}
 */
function powerText(s) {
  if (s.kind === "heal" || s.kind === "partyHeal") return T.powerHeal(s.power ?? 0);
  if (s.kind === "daunt") return T.powerDaunt(s.turns ?? 0);
  if (s.incite) return T.powerIncite(s.incite, s.turns ?? 0);
  if (s.buff) return T.powerBuff(s.buff, s.turns ?? 0);
  if (s.ail === "burn" && s.kind === "status") return T.powerBurn(s.burnUp ?? 1);
  if (s.ail && s.kind === "status") return T.powerAil(TEXT.ailNames[s.ail], s.turns ?? 0);
  if (s.hits && s.power) return T.powerHits(s.power, s.hits);
  return s.power ? T.powerAttack(s.power) : T.powerNone;
}

/**
 * 足元のアイテムの説明の行。装備品なら、主人公の同じ枠の今の装備と、付け替えたときの能力の差も。
 * @param {GameState} state
 * @returns {string[]}
 */
export function footDetail(state) {
  const kind = itemAt(state, state.player);
  if (!kind) return [];
  const item = itemById(kind);
  const slot = EQUIP_SLOTS.find((x) => x === item.slot);
  if (item.effect !== "equip" || !slot) return [item.description];
  const wornId = state.player.equipment[slot];
  const worn = wornId ? itemById(wornId) : null;
  const diffs = /** @type {const} */ (["hp", "atk", "def", "spd", "luk"]).flatMap((k) => {
    const n = (item.bonus?.[k] ?? 0) - (worn?.bonus?.[k] ?? 0);
    return n === 0 ? [] : [T.diff(STAT_NAMES[k], n)];
  });
  return [item.description, T.askWorn(worn ? `${worn.name}（${worn.description}）` : TEXT.equipNone), diffs.length > 0 ? T.askDiff(diffs.join("・")) : T.askSame];
}
