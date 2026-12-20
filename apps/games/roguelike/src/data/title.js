import { COLOR } from "@kit/styles";

/** 隊列の道の種類（主に進む向き）。斜めは床の縦横に対する見た目の傾きに合わせる。 */
export const TITLE_DIRECTIONS = /** @type {const} */ (["e", "w", "s", "se"]);
/** 長さの単位は駒の大きさ。turnReach は曲がる場所の横の縁からの最小の距離、routeSets は1回の抽選で作る道の組数。
 * perHero は主人公1種類あたりの人数（それぞれが followers 体を連れる）、firstDelayMs と maxDelayMs は最初と2回目からの、出てくるまでの待ち時間の上限 */
export const TITLE_WALK = Object.freeze({
  followers: 3, shinyRate: 1 / 20, ssRate: 1 / 36,
  gap: 1.05, edge: 1.15, speed: 2.025,
  clearance: 2, pathTop: 1.25, pathBottom: 0.40, turnReach: 4.2, routeSets: 3,
  perHero: 2, firstDelayMs: 5000, maxDelayMs: 9000,
  cycleMs: 2250, strideMs: 430 / 1.5, bounce: 0.065, phase: 85,
  minCell: 16, maxCell: 80, cellStep: 8, widthCells: 6.5, heightCells: 4.7, maxPixelRatio: 2,
  desktopHeightRatio: 0.26, panelGapPx: 2,
  actorScale: 1, // 歩く隊列は床の1マスと同じ大きさ
});

/** 既存の石床と光源の設定。 */
export const TITLE_STAGE = Object.freeze({
  theme: "sunkenRuins", dark: COLOR.void, warm: COLOR.hot, gold: COLOR.accent, flame: COLOR.white,
  ambientShade: 0.68,
  radius: 4.85, variation: 0.19, glowRadius: 0.68,
  torchSide: 0.18, torchHeight: 0.20, torchCore: 0.095, torchBase: 0.14,
});
export const TITLE_TORCH = Object.freeze({ weapon: "club", armor: null, accessory: null });

/** タイトル画面の配色。CSS にはカスタムプロパティで渡す。 */
export const TITLE_COLORS = Object.freeze({
  ink: COLOR.white, muted: COLOR.text, border: COLOR.border, background: COLOR.background,
  panel: COLOR.surface + "d4", button: COLOR.background + "db", outline: COLOR.void,
  accent: COLOR.accent, link: COLOR.cold,
});
