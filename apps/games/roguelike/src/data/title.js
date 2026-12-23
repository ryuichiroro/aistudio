import { COLOR } from "@kit/styles";

/** 隊列の道の種類（主に進む向き）。斜めは床の縦横に対する見た目の傾きに合わせる。 */
export const TITLE_DIRECTIONS = /** @type {const} */ (["e", "w", "s", "se"]);
/** 長さの単位は駒の大きさ（＝床の1マス。冒険中の盤面と同じ。ui/layout.js の runCellPx）。turnReach は曲がる場所の横の縁からの最小の距離、routeSets は1回の抽選で作る道の組数。
 * perHero は主人公1種類あたりの人数（それぞれが followers 体を連れる）、firstDelayMs と maxDelayMs は最初と2回目からの、出てくるまでの待ち時間の上限。
 * openingSpan は開いた瞬間から見えている隊列が、文字とメニューに隠れずに歩ける長さの目安、openingMargin はそのとき駒の周りに空ける幅 */
export const TITLE_WALK = Object.freeze({
  followers: 3, shinyRate: 1 / 20, ssRate: 1 / 36,
  gap: 1.05, edge: 1.15, speed: 2.025,
  clearance: 2, pathTop: 1.25, pathBottom: 0.40, turnReach: 4.2, routeSets: 3,
  perHero: 2, firstDelayMs: 5000, maxDelayMs: 9000,
  cycleMs: 2250, strideMs: 430 / 1.5, bounce: 0.065, phase: 85,
  maxPixelRatio: 2,
  openingSpan: 4, openingMargin: 0.2,
});

/** 既存の石床と光源の設定。ambientShade は光の届かない床の暗さ、memberFade は光から離れた仲間の薄さ。 */
export const TITLE_STAGE = Object.freeze({
  theme: "sunkenRuins", dark: COLOR.void, warm: COLOR.hot, gold: COLOR.accent, flame: COLOR.white,
  ambientShade: 0.42, memberFade: 0.22,
  radius: 4.85, variation: 0.19, glowRadius: 0.68,
  torchSide: 0.18, torchHeight: 0.20, torchCore: 0.095, torchBase: 0.14,
});
/** メニューの大きさ。share は画面の高さに占める割合の上限、row は行の高さの上限（px）、extra は一番上の行だけ高くする分、font は行の高さに対する文字の大きさ。wide は 1 列、compact はスマホの縦の 2 列 */
export const TITLE_MENU = Object.freeze({
  wide: Object.freeze({ share: 0.71, row: 66 }), compact: Object.freeze({ share: 0.52, row: 58 }),
  padding: 12, gap: 8, extra: 13, font: 0.44, maxFont: 28,
});
export const TITLE_TORCH = Object.freeze({ weapon: "club", armor: null, accessory: null });

const logoPink = `color-mix(in srgb, ${COLOR.rare}, ${COLOR.danger} 56%)`;

/** タイトル画面の配色。CSS にはカスタムプロパティで渡す。 */
export const TITLE_COLORS = Object.freeze({
  ink: COLOR.white, muted: COLOR.text, border: COLOR.border, background: COLOR.background,
  panel: COLOR.surface + "d4",
  accent: COLOR.accent, link: COLOR.cold, shade: COLOR.void + "a8",
  "logo-outline": `color-mix(in srgb, ${COLOR.earth} 34%, ${COLOR.void})`,
  "logo-gold-low": `color-mix(in srgb, ${COLOR.accent} 78%, ${COLOR.void})`,
  "logo-pink-high": `color-mix(in srgb, ${logoPink} 26%, ${COLOR.white})`,
  "logo-pink": logoPink,
  "logo-pink-low": `color-mix(in srgb, ${logoPink} 78%, ${COLOR.void})`,
});
