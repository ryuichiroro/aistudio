// 画面の並べ方（GD 37.3）: 横長なら盤面の右に、縦長なら盤面の下に情報パネル。表示領域いっぱいに広げ、ページはスクロールさせない。
// 盤面とパネルの大きさは表示領域の大きさだけから px で決める（中身の量では変わらない）。
import { THEME, LAYOUT, TOUCH } from "../data/view.js";
import { PANEL } from "../data/panel.js";

/**
 * @typedef {object} LayoutParts
 * @property {HTMLElement} root 全体（表示領域いっぱい）
 * @property {HTMLElement} main 盤面の列（上の行・盤面）
 * @property {HTMLElement} status 上の行（Lv・HP など）
 * @property {HTMLElement} board 盤面の枠
 * @property {HTMLElement} side 情報パネル
 */
/** @typedef {{ width: number, height: number }} Size */
/**
 * 並べ方。tabs は持ち物・仲間・ログをタブで切り替えるか。大きさは CSS px
 * @typedef {{ wide: boolean, tabs: boolean, statusHeight: number, board: Size, side: Size }} LayoutPlan
 */

/**
 * 表示領域の大きさから並べ方を決める（DOM を使わない）。縦長では、盤面が正方形になるまで盤面を優先し、残りを情報パネルに（上限を超えた分は盤面に）回す。
 * @param {number} width 表示領域の幅（CSS px）
 * @param {number} height 表示領域の高さ
 * @returns {LayoutPlan}
 */
export function layoutPlan(width, height) {
  const { gap } = LAYOUT;
  const wide = width >= height * LAYOUT.wideRatio;
  const w = Math.max(1, width - gap * 2);
  const h = Math.max(1, height - gap * 2);
  const sideWidth = wide ? Math.min(LAYOUT.sideWidth, Math.floor(width * LAYOUT.sideMaxRatio)) : w;
  const boardWidth = wide ? Math.max(1, w - gap - sideWidth) : w;
  const statusHeight = PANEL.statusLine * (boardWidth < PANEL.mainNarrow ? 2 : 1);
  if (wide) {
    return { wide, tabs: height < PANEL.tabsBelow, statusHeight, board: { width: boardWidth, height: Math.max(1, h - statusHeight) }, side: { width: sideWidth, height: h } };
  }
  const buttons = (TOUCH.toolbarHeight + gap) * 2;
  const rest = Math.max(2, h - statusHeight - gap - buttons);
  const panel = Math.min(Math.floor(rest / 2), Math.max(PANEL.panelMin, Math.min(PANEL.panelMax, rest - boardWidth)));
  return { wide, tabs: true, statusHeight, board: { width: boardWidth, height: rest - panel }, side: { width: w, height: buttons + panel } };
}

/**
 * 決まった部分の style を付ける。大きさを変えるのは applyLayout。
 * @param {LayoutParts} p
 */
export function initLayout(p) {
  const html = document.documentElement;
  html.style.height = "100%";
  for (const name of ["text-size-adjust", "-webkit-text-size-adjust"]) html.style.setProperty(name, "100%"); // スマホで文字だけ大きくされて枠からあふれるのを防ぐ
  Object.assign(document.body.style, { margin: "0", height: "100%", overflow: "hidden", background: THEME.background });
  const gap = `${LAYOUT.gap}px`;
  Object.assign(p.root.style, {
    position: "relative", display: "flex", boxSizing: "border-box", width: "100%", height: "100dvh", gap, padding: gap, overflow: "hidden",
    color: THEME.text, fontFamily: THEME.font, fontSize: `${LAYOUT.fontSize}px`, lineHeight: "1.35", overflowWrap: "anywhere",
  });
  Object.assign(p.main.style, { display: "flex", flexDirection: "column", flex: "none", overflow: "hidden" });
  Object.assign(p.status.style, { flex: "none", overflow: "hidden" });
  Object.assign(p.board.style, { flex: "none" });
  Object.assign(p.side.style, { display: "flex", flexDirection: "column", flex: "none", gap, overflow: "hidden" });
}

/**
 * 並べ方を style に反映する。
 * @param {LayoutParts} p
 * @param {LayoutPlan} plan
 */
export function applyLayout(p, plan) {
  p.root.dataset.layout = plan.wide ? "wide" : "tall";
  p.root.style.flexDirection = plan.wide ? "row" : "column";
  p.main.style.width = `${plan.board.width}px`;
  p.status.style.height = `${plan.statusHeight}px`;
  Object.assign(p.board.style, { width: `${plan.board.width}px`, height: `${plan.board.height}px` });
  Object.assign(p.side.style, { width: `${plan.side.width}px`, height: `${plan.side.height}px` });
}
