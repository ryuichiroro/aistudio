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
  note: `振り直しはできない。1 つの能力に ${ALLOT.cap} ポイントまで`,
  /** @param {StatKey} stat @param {number} used */
  row: (stat, used) => `${STAT_NAMES[stat]} +${ALLOT.gain[stat]}（${used}/${ALLOT.cap}）`,
  auto: "残りをおまかせで振る",
  /** 状態の欄の、Lv の横の印 @param {number} left */
  badge: (left) => `＋${left}`,
  badgeTip: "まだ振っていない能力ポイントがある。ここを押してステータス画面で振る",
  /** レベルアップの画面の行 @param {number} n */
  gained: (n) => `能力ポイント +${n}（ステータス画面で振る）`,
});
