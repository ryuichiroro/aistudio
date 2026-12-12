// レベルアップ・スキルの入れ替え・アイテムの確認に出す中身（GD 35 章）。DOM を使わない。
import { EQUIP_SLOTS, STAT_KEYS } from "../data/rules.js";
import { MESSAGES, STAT_NAMES } from "../data/messages.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { TEXT } from "../data/view.js";
import { skillById } from "../data/skills.js";
import { itemById } from "../data/items.js";
import { itemAt } from "../core/items.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/log.js").GameEvent} GameEvent */
/** @typedef {Extract<GameEvent, { kind: "levelUp" }>} LevelUpEvent */
/** @typedef {{ from: number, to: number, rows: string[], learned: { name: string, desc: string }[] }} LevelUpView 上がる前と後の Lv、上がった能力の行、新しく覚えたスキル */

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
    rows: STAT_KEYS.filter((k) => last.after[k] > first.before[k]).map((k) => T.statRow(STAT_NAMES[k], first.before[k], last.after[k])),
    learned: ups.flatMap((e) => (e.learned ? [skillById(e.learned)] : [])).map((s) => ({ name: s.name, desc: s.desc })),
  };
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
  const s = skillById(id);
  return { name: s.name, lines: [s.desc, T.range(T.ranges[s.kind](s.range ?? 1, hero)), T.power(powerText(s)), T.cooldown(s.cooldown)] };
}

/**
 * @param {Readonly<import("../data/skills.js").Skill>} s
 * @returns {string}
 */
function powerText(s) {
  if (s.kind === "heal" || s.kind === "partyHeal") return T.powerHeal(s.power ?? 0);
  if (s.kind === "daunt") return T.powerDaunt(s.turns ?? 0);
  if (s.buff) return T.powerBuff(s.buff, s.turns ?? 0);
  if (s.ail) return T.powerAil(TEXT.ailNames[s.ail], s.turns ?? 0);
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
  const diffs = /** @type {const} */ (["hp", "atk", "def", "spd"]).flatMap((k) => {
    const n = (item.bonus?.[k] ?? 0) - (worn?.bonus?.[k] ?? 0);
    return n === 0 ? [] : [T.diff(STAT_NAMES[k], n)];
  });
  return [item.description, T.askWorn(worn ? `${worn.name}（${worn.description}）` : TEXT.equipNone), diffs.length > 0 ? T.askDiff(diffs.join("・")) : T.askSame];
}
