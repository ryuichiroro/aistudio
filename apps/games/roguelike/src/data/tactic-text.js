// 仲間の作戦の名前と、作戦の画面まわりの文言（GD 26.6）。

/**
 * 仲間の作戦の名前（GD 26.6）。short はカードのボタンに出す短い名前
 * @type {Readonly<Record<import("./rules.js").Tactic, { name: string, short: string }>>}
 */
export const TACTIC_NAMES = Object.freeze({
  together: Object.freeze({ name: "いっしょに戦う", short: "戦う" }),
  follow: Object.freeze({ name: "ついてきて", short: "ついて" }),
  free: Object.freeze({ name: "自由に戦う", short: "自由" }),
});

/** 作戦の画面まわりの文言 */
export const TACTIC_TEXT = Object.freeze({
  /** @param {string} tactic */
  cardTip: (tactic) => `作戦: ${tactic}（押すと切り替え）`,
  /** @param {string} tactic */
  allButton: (tactic) => `全員: ${tactic}`,
  allTip: "全員の作戦をまとめて切り替える{（R キー。P のあと番号キーで 1 体ずつ）}",
});
