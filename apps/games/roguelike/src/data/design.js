// 画面デザインの共通の値（GD 211 章）: 重なり順・文字の大きさ・余白・キーボードの選択枠。色は @kit/styles と view.js の THEME。
// JS からは Z・TEXT_SIZE・SPACE を、CSS からは DESIGN_VARS の名前（ui/design-vars.js が html に付ける）を使う。
import { COLOR, FONT, RADIUS } from "@kit/styles";

/**
 * 重なり順（z-index）。大きいほど手前。同じ値どうしは、ui/render.js で後に置いたものが手前。
 * - board: 盤面に重ねる案内・地図・モンスターのメニュー / window: 盤面の上の窓（ステータス・申し出・足元・階段）
 * - screen: タイトルと終了の画面 / popup: 持ち物のメニュー / confirm: 答えるまで先に進まない確認（習得・レベルアップ・中断）
 * - panel: 設定・図鑑・遊び方 / entry: 名前の入力と、記録・出発の画面 / titleWindow: タイトルの窓
 * - debug: 開発用の確認の表示（?audiodebug）。操作は受けない
 * - inner: 上のどれかの中だけで比べる値（地図の中の閉じるボタンなど）
 */
export const Z = Object.freeze({
  board: "1", window: "1", screen: "2", popup: "2", confirm: "2", panel: "3", entry: "4", titleWindow: "6", debug: "99",
  inner: "1",
});

/**
 * 画面の書体（GD 234 章）。1 つ目は同梱の M PLUS Rounded 1c（base.css の @font-face。本文は Medium、見出し・名前・数字・ボタンは Bold）。
 * 2 つ目からは、届くまでと届かなかったとき、入っていない文字に使う。タイトルのロゴとメニューは title.css で決める。
 */
export const FONT_FAMILY = `"Game Text", ${FONT.mono}`;

/**
 * 立体のボタンの色（buttons.css）: 面、上と左の明るい縁、右と下の暗い縁、文字。line は外側の線。
 * cancel は、やめる・戻る・閉じる（通常より地を暗く、縁を弱くする。文字は明るいまま）。off は使用不可（縁を付けない）、pressed は決定の「選択中」（へこんで見える）。note・warn は通常の面に重ねる、説明と悪い変化の文字（面の上で 4.5:1 以上）
 */
export const BUTTON = Object.freeze({
  line: "#0b0d14", note: COLOR.text, warn: "#ff9d94",
  normal: Object.freeze({ face: "#343a50", light: "#555d7a", shade: "#20253a", text: COLOR.white }),
  decide: Object.freeze({ face: "#f2b63c", light: "#ffe08a", shade: "#a8691c", text: "#2a1705" }),
  danger: Object.freeze({ face: "#a83a3a", light: "#d96a60", shade: "#6b1f28", text: COLOR.white }),
  cancel: Object.freeze({ face: "#252a3a", light: "#3d445c", shade: "#141723", text: COLOR.text }),
  pressed: Object.freeze({ face: "#1a1e2c", light: "#0b0d14", shade: "#555d7a", text: COLOR.accent }),
  off: Object.freeze({ face: "#1a1e2c", light: "#1a1e2c", shade: "#1a1e2c", text: COLOR.disabled }),
});

/**
 * 窓の共通の見た目（GD 243 章。windows.css・ui/window.js）。枠の色は 3 種類だけ:
 * - normal: ふつうの窓 / alert: 注意が必要な窓（ぬしの登場・空腹の案内・取り消せない操作の確認） / menu: 押した所のそばに出る小さなメニュー（敵・持ち物・自分・向き選び）
 * face は地の色、dim は背後の暗さ（背後を押せない窓だけ。盤面を見ながら選ぶ窓では暗くしない）、shadow は影。pad と gap は内側の余白とすき間、small・medium・large は幅（px）
 */
export const WINDOW = Object.freeze({
  normal: COLOR.accent, alert: COLOR.danger, menu: COLOR.muted,
  face: COLOR.surface, dim: "rgba(10, 11, 15, 0.72)", shadow: "0 4px 16px rgba(0, 0, 0, 0.6)",
  pad: 12, gap: 8, small: 400, medium: 560, large: 840,
});

/** 窓の右上のボタン（GD 243 章）: 見るだけの窓は close、1 つ前の画面に帰る窓は back */
export const WINDOW_TEXT = Object.freeze({ close: "閉じる{（Esc）}", back: "戻る{（Esc）}" });

/** 個体値の星の色: 付いた分と、空の分 */
export const STAR = Object.freeze({ full: COLOR.accent, empty: "#4a5064" });

/** 文字の大きさ（px） */
export const TEXT_SIZE = Object.freeze({ xs: 12, sm: 13, md: 14, lg: 16, xl: 20 });

/** 遊び方の文字（画面の px。GD 252 章）: 説明・見出し・補足。wide は広い画面（1920×1080 など）、pc はそれより狭い PC、phone はスマホ。境目は help.css */
export const HELP_TEXT = Object.freeze({
  wide: Object.freeze({ text: 22, head: 26, note: 16 }),
  pc: Object.freeze({ text: 18, head: 22, note: 14 }),
  phone: Object.freeze({ text: 16, head: 19, note: 14 }),
  line: 1.6,
});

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
  ...named("color", { text: COLOR.text, white: COLOR.white, background: COLOR.background, panel: COLOR.surface, border: COLOR.border, accent: COLOR.accent, danger: COLOR.danger, muted: COLOR.muted, disabled: COLOR.disabled }),
  ...Object.entries(BUTTON).flatMap(([kind, value]) => (typeof value === "string" ? [[`--btn-${kind}`, value]] : named(`btn-${kind}`, value))),
  ...Object.entries(WINDOW).map(([name, value]) => [`--win-${name}`, typeof value === "number" ? `${value}px` : value]),
  ...Object.entries(HELP_TEXT).flatMap(([size, value]) => (typeof value === "number" ? [[`--help-${size}`, String(value)]] : named(`help-${size}`, value, "px"))),
  ["--color-scroll", COLOR.decor],
  ["--radius", `${RADIUS.small}px`],
  ["--focus-color", FOCUS_RING.color], ["--focus-width", `${FOCUS_RING.width}px`], ["--focus-offset", `${FOCUS_RING.offset}px`],
]));
