// 情報パネルとキーの表示（GD 37 章）の数値と文言。

/** @typedef {"never" | "always"} KeyHints キーの表示: 表示しない / 常に表示 */
/** @typedef {"items" | "allies" | "log"} PanelTab */

/** 設定を切り替える順 @type {readonly KeyHints[]} */
export const KEY_HINTS = Object.freeze(["never", "always"]);

/** スマホとみなす条件（指で操作し、マウスを乗せられない） */
export const PHONE_QUERY = "(hover: none) and (pointer: coarse)";

/**
 * 並べ方の寸法（px）: 横長でも高さが tabsBelow 未満ならタブにする。heroLine は上の表示の 1 行目（名前と HP バー）、statusLine は 2 行目とログの 1 行の高さ。
 * 縦長の情報欄（タブと中身）の高さは panelMin〜panelMax（panelMin は 8 方向パッドが入る高さ）。tabHeight はタブのボタン、allyMinWidth は仲間のカードの最小の幅、overlayLines は盤面に重ねるログの行数
 */
export const PANEL = Object.freeze({ tabsBelow: 560, heroLine: 22, statusLine: 19, panelMin: 156, panelMax: 240, tabHeight: 34, allyMinWidth: 190, overlayLines: 2 });

/** 仲間のカードのスキルの札（GD 81 章）: 文字の大きさと、スキルを使わない仲間の薄さ */
export const ALLY_SKILLS = Object.freeze({ fontSize: "0.7em", offOpacity: "0.5" });

/**
 * スマホの仲間欄（GD 226 章）: カードの絵の倍率・文字の大きさ・行の高さ・HP バーの高さ（px）・押せる高さ（px）・余白と間。nameMin は名前の幅の目安（これより狭くなるなら絵の下へ）、hintMin は案内の幅の目安
 */
export const PHONE_ALLY = Object.freeze({ spriteScale: 1, fontSize: "12px", lineHeight: "1.2", barHeight: 4, tapHeight: 44, tapPadding: "0 8px", padding: "3px", gap: "4px", rowGap: "2px", chipPadding: "0 2px", nameMin: "3em", hintMin: "7em" });

export const PHONE_ALLY_TEXT = Object.freeze({
  hint: "仲間を押すと、技とステータス",
  /** @param {number} level */
  level: (level) => `Lv${level}`,
  /** @param {number} hp @param {number} maxHp */
  hp: (hp, maxHp) => `HP${hp}/${maxHp}`,
});

/** 仲間の順番選びの番号（GD 248 章）: 枠の大きさ・文字・絵の角からのずれ（small は絵の小さいスマホの仲間欄）、枠の線、押したカードの金の枠に足す太さ、「順番」のボタンの幅 */
export const ORDER_MARK = Object.freeze({ normal: Object.freeze({ size: "20px", fontSize: "16px", offset: "-5px" }), small: Object.freeze({ size: "18px", fontSize: "15px", offset: "-7px" }), line: "1px", frame: "1px", buttonWidth: "56px" });

/** 出発前の「一緒に行く仲間」の小さいカード（GD 248 章） */
export const DEPARTURE_PARTY = Object.freeze({ spriteScale: 2, gap: "6px", padding: "4px", fontSize: "12px", lineHeight: "1.25", tapHeight: "44px", tapPadding: "0 10px", buttonWidth: "4.5em", maxWidth: "600px" });

export const PANEL_TEXT = Object.freeze({
  keyHintsSetting: "キーの表示",
  keyHints: Object.freeze({ never: "表示しない", always: "常に表示" }),
  logTitle: "ログ",
});
