// 能力ポイント（GD 172 章）: 主人公のレベルが 1 上がるごとに 1 ポイント。ステータス画面で好きな能力に振る。数値と文言。
import { STAT_NAMES } from "./messages.js";

/** @typedef {import("./monsters.js").StatKey} StatKey */

/**
 * gain 1 ポイントで上がる量、perLevel 1 レベルでもらえる数、auto おまかせで振る割合（書いた能力だけに、この比に近づくように振る）
 */
export const ALLOT = Object.freeze({
  perLevel: 1,
  gain: Object.freeze(/** @type {Record<StatKey, number>} */ ({ hp: 5, atk: 1, def: 1, spd: 1, luk: 1 })),
  auto: Object.freeze(/** @type {Partial<Record<StatKey, number>>} */ ({ atk: 2, def: 2, hp: 1 })),
});

/** 振る欄の列の幅（GD 240 章）: 名前・前の値・矢印・後の値・−・振った数・＋。値の桁が増えても − ＋ の位置が動かないよう、値の幅は決めておく */
export const ALLOT_COLUMNS = "max-content 2.2em 1.2em 2.2em max-content 3em max-content";

/** 画面の文言 */
export const ALLOT_TEXT = Object.freeze({
  /** @param {number} left */
  title: (left) => `能力ポイント　残り ${left}`,
  note: `＋ − で仮に振り、「反映する」で決まる。決めたあとの振り直しはできない`,
  /** @param {number} used 仮の分も入れた数 */
  used: (used) => `${used} pt`,
  minus: "−",
  plus: "＋",
  /** 読み上げ用 @param {StatKey} stat @param {boolean} up */
  step: (stat, up) => `${STAT_NAMES[stat]}を 1 ポイント${up ? "増やす" : "減らす"}`,
  apply: "反映する",
  /** レベルアップの画面のボタン。押すと振る欄に替わる @param {number} left */
  open: (left) => `能力ポイント +${left}{（T）}`,
  /** スマホのステータスで、振る欄を開くボタン */
  spend: "振る",
  /** レベルアップの画面で振るときの、キーの案内 */
  keys: "{番号キー: 上の能力から順に 1 ポイント　Enter: 反映する}",
  auto: "おまかせ",
  /** 状態の欄の、Lv の横の印 @param {number} left */
  badge: (left) => `＋${left}`,
  badgeTip: "まだ振っていない能力ポイントがある。ここを押してステータス画面で振る",
  /** 選ぶもののないレベルアップの札の行 @param {number} n */
  gained: (n) => `能力ポイント +${n}（Lv の横の ＋ から振れる）`,
});
