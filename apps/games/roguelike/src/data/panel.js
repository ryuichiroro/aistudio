// 情報パネルとキーの表示（GD 37 章）の数値と文言。

/** @typedef {"auto" | "always" | "never"} KeyHints キーの表示: 自動（キーボードで操作しているときだけ）/ 常に表示 / 表示しない */
/** @typedef {"items" | "allies" | "log"} PanelTab */

/** 設定を切り替える順 @type {readonly KeyHints[]} */
export const KEY_HINTS = Object.freeze(["auto", "always", "never"]);

/** スマホとみなす条件（指で操作し、マウスを乗せられない） */
export const PHONE_QUERY = "(hover: none) and (pointer: coarse)";

/**
 * 並べ方の寸法（px）: 横長でも高さが tabsBelow 未満ならタブにする。heroLine は上の表示の 1 行目（名前と HP バー）、statusLine は 2 行目とログの 1 行の高さ。
 * 縦長の情報欄（タブと中身）の高さは panelMin〜panelMax（panelMin は 8 方向パッドが入る高さ）。tabHeight はタブのボタン、allyMinWidth は仲間のカードの最小の幅、overlayLines は盤面に重ねるログの行数
 */
export const PANEL = Object.freeze({ tabsBelow: 560, heroLine: 22, statusLine: 19, panelMin: 156, panelMax: 240, tabHeight: 34, allyMinWidth: 190, overlayLines: 2 });

/** 仲間のカードのスキルの札（GD 81 章）: 文字の大きさと、スキルを使わない仲間の薄さ */
export const ALLY_SKILLS = Object.freeze({ fontSize: "0.75em", offOpacity: "0.5" });

export const PANEL_TEXT = Object.freeze({
  keyHintsSetting: "キーの表示",
  keyHints: Object.freeze({ auto: "自動", always: "常に表示", never: "表示しない" }),
  logTitle: "ログ",
});
