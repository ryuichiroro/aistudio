// 画面デザインの共通の値（GD 211 章）: 重なり順・文字の大きさ・余白・キーボードの選択枠。色は @kit/styles と view.js の THEME。
// JS からは Z・TEXT_SIZE・SPACE を、CSS からは DESIGN_VARS の名前（ui/design-vars.js が html に付ける）を使う。
import { COLOR, FONT, RADIUS } from "@kit/styles";

/**
 * 重なり順（z-index）。大きいほど手前。同じ値どうしは、ui/render.js で後に置いたものが手前。
 * - board: 盤面に重ねる案内・地図・モンスターのメニュー / window: 盤面の上の窓（ステータス・申し出・足元・階段）
 * - screen: タイトルと終了の画面 / popup: 持ち物のメニュー / confirm: 答えるまで先に進まない確認（習得・レベルアップ・中断）
 * - panel: 設定・図鑑・遊び方 / entry: 名前の入力と、記録・出発の画面 / titleWindow: タイトルの窓
 * - debug: 開発用の確認の表示（?audiodebug）。操作は受けない
 * - inner・titleBack: 上のどれかの中だけで比べる値（地図の中の戻るボタンなど、タイトルの窓の戻るボタン）
 */
export const Z = Object.freeze({
  board: "1", window: "1", screen: "2", popup: "2", confirm: "2", panel: "3", entry: "4", titleWindow: "6", debug: "99",
  inner: "1", titleBack: "2",
});

/**
 * 画面の書体（GD 234 章）。1 つ目は同梱の M PLUS Rounded 1c（base.css の @font-face。本文は Medium、見出し・名前・数字・ボタンは Bold）。
 * 2 つ目からは、届くまでと届かなかったとき、入っていない文字に使う。タイトルのロゴとメニューは title.css で決める。
 */
export const FONT_FAMILY = `"Game Text", ${FONT.mono}`;

/**
 * 立体のボタンの色（buttons.css）: 面、上と左の明るい縁、右と下の暗い縁、文字。line は外側の線。
 * off は使用不可（縁を付けない）、pressed は決定の「選択中」（へこんで見える）。note・warn は通常の面に重ねる、説明と悪い変化の文字（面の上で 4.5:1 以上）
 */
export const BUTTON = Object.freeze({
  line: "#0b0d14", note: COLOR.text, warn: "#ff9d94",
  normal: Object.freeze({ face: "#343a50", light: "#555d7a", shade: "#20253a", text: COLOR.white }),
  decide: Object.freeze({ face: "#f2b63c", light: "#ffe08a", shade: "#a8691c", text: "#2a1705" }),
  danger: Object.freeze({ face: "#a83a3a", light: "#d96a60", shade: "#6b1f28", text: COLOR.white }),
  pressed: Object.freeze({ face: "#1a1e2c", light: "#0b0d14", shade: "#555d7a", text: COLOR.accent }),
  off: Object.freeze({ face: "#1a1e2c", light: "#1a1e2c", shade: "#1a1e2c", text: COLOR.disabled }),
});

/** 個体値の星の色: 付いた分と、空の分 */
export const STAR = Object.freeze({ full: COLOR.accent, empty: "#4a5064" });

/** 文字の大きさ（px） */
export const TEXT_SIZE = Object.freeze({ xs: 12, sm: 13, md: 14, lg: 16, xl: 20 });

/** 余白（px） */
export const SPACE = Object.freeze({ xs: 4, sm: 6, md: 8, lg: 12, xl: 16 });

/** キーボードで選んだものの枠: 太さと、部品から離す距離（px）。出し方は index.html */
export const FOCUS_RING = Object.freeze({ color: COLOR.accent, width: 2, offset: 2 });

/** 選択枠が部品の外に出る長さ */
export const FOCUS_ROOM = `${FOCUS_RING.width + FOCUS_RING.offset}px`;

/** @param {string} head @param {Readonly<Record<string, string | number>>} values @param {string} [unit] */
const named = (head, values, unit = "") => Object.entries(values).map(([name, value]) => [`--${head}-${name}`, `${value}${unit}`]);

/** CSS から使う変数 { 名前: 値 }（例: --z-titleWindow・--text-md・--space-lg・--focus-color） @type {Readonly<Record<string, string>>} */
export const DESIGN_VARS = Object.freeze(Object.fromEntries([
  ...named("z", Z), ...named("text", TEXT_SIZE, "px"), ...named("space", SPACE, "px"),
  ...named("color", { text: COLOR.text, white: COLOR.white, background: COLOR.background, panel: COLOR.surface, border: COLOR.border, accent: COLOR.accent, danger: COLOR.danger, disabled: COLOR.disabled }),
  ...Object.entries(BUTTON).flatMap(([kind, value]) => (typeof value === "string" ? [[`--btn-${kind}`, value]] : named(`btn-${kind}`, value))),
  ["--color-scroll", COLOR.decor],
  ["--radius", `${RADIUS.small}px`],
  ["--focus-color", FOCUS_RING.color], ["--focus-width", `${FOCUS_RING.width}px`], ["--focus-offset", `${FOCUS_RING.offset}px`],
]));
