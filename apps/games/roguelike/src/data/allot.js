// 能力ポイント（GD 172 章）: 主人公のレベルが 1 上がるごとに 1 ポイント。ステータス画面で好きな能力に振る。数値と文言。
import { STAT_NAMES } from "./messages.js";

/** @typedef {import("./monsters.js").StatKey} StatKey */

/**
 * gain 1 ポイントで上がる量、cap 1 つの能力に振れる数、perLevel 1 レベルでもらえる数、auto おまかせで振る割合（書いた能力だけに、この比に近づくように振る）
 */
export const ALLOT = Object.freeze({
  perLevel: 1,
  cap: 10,
  gain: Object.freeze(/** @type {Record<StatKey, number>} */ ({ hp: 5, atk: 1, def: 1, spd: 1, luk: 1 })),
  auto: Object.freeze(/** @type {Partial<Record<StatKey, number>>} */ ({ atk: 2, def: 2, hp: 1 })),
});

/** 画面の文言 */
export const ALLOT_TEXT = Object.freeze({
  /** @param {number} left */
  title: (left) => `能力ポイント　残り ${left}`,
  note: `＋ − で仮に振り、「反映する」で決まる。決めたあとの振り直しはできない。1 つの能力に ${ALLOT.cap} まで`,
  /** @param {StatKey} stat @param {number} now 今の値 @param {number} next 仮に振ったあとの値 */
  row: (stat, now, next) => `${STAT_NAMES[stat]} ${now}${next === now ? "" : ` → ${next}`}`,
  /** @param {number} used 仮の分も入れた数 */
  used: (used) => `${used}/${ALLOT.cap}`,
  minus: "−",
  plus: "＋",
  /** 読み上げ用 @param {StatKey} stat @param {boolean} up */
  step: (stat, up) => `${STAT_NAMES[stat]}を 1 ポイント${up ? "増やす" : "減らす"}`,
  apply: "反映する",
  later: "あとで振る{（Enter / Esc）}",
  reset: "仮の分を戻す",
  auto: "おまかせ",
  /** 状態の欄の、Lv の横の印 @param {number} left */
  badge: (left) => `＋${left}`,
  badgeTip: "まだ振っていない能力ポイントがある。ここを押してステータス画面で振る",
  /** レベルアップの画面の行 @param {number} n */
  gained: (n) => `能力ポイント +${n}`,
});
