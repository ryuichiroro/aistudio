// 画面デザインの共通の値（GD 211 章）: 重なり順・文字の大きさ・余白・キーボードの選択枠。色は @kit/styles と view.js の THEME。
// JS からは Z・TEXT_SIZE・SPACE を、CSS からは DESIGN_VARS の名前（ui/design-vars.js が html に付ける）を使う。
import { COLOR, RADIUS } from "@kit/styles";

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
  ["--radius", `${RADIUS.small}px`],
  ["--focus-color", FOCUS_RING.color], ["--focus-width", `${FOCUS_RING.width}px`], ["--focus-offset", `${FOCUS_RING.offset}px`],
]));
