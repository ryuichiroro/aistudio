// 画面の並べ方（GD 37.3）: 横長なら盤面の右に、縦長なら盤面の下に情報パネル。表示領域いっぱいに広げ、ページはスクロールさせない。
// 盤面とパネルの大きさは表示領域の大きさだけから px で決める（中身の量では変わらない）。
import { FOCUS_ROOM } from "../data/design.js";
import { OBJECTIVE_VIEW } from "../data/first-steps.js";
import { TOOLBAR } from "../data/keys.js";
import { MAP_VIEW } from "../data/map-view.js";
import { BOARD_VIEW, THEME, LAYOUT, PHONE, SKILL_NAME, TOUCH } from "../data/view.js";
import { HERO_SKILLS } from "../data/skills.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { PANEL } from "../data/panel.js";
import { fitScale } from "./camera.js";
import { uiScale } from "./ui-scale.js";

/**
 * @typedef {object} LayoutParts
 * @property {HTMLElement} root 全体（表示領域いっぱい）
 * @property {HTMLElement} main 盤面の列（上の表示・盤面）
 * @property {HTMLElement} status 上の表示（名前・HP バーなど）
 * @property {HTMLElement} board 盤面の枠
 * @property {HTMLElement} side 情報パネル
 */
/** @typedef {{ width: number, height: number }} Size */
/**
 * 並べ方。tabs は持ち物・仲間・ログをタブで切り替えるか（スマホ）。skillHeight はスキルのボタンの高さ、panel は情報パネルの中のタブと中身の高さ。大きさは CSS px
 * @typedef {{ wide: boolean, tabs: boolean, statusHeight: number, skillHeight: number, panel: number, board: Size, side: Size }} LayoutPlan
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
  const statusHeight = PANEL.heroLine + PANEL.statusLine;
  if (wide) {
    const tabs = height < PANEL.tabsBelow, skillHeight = tabs ? PHONE.skillHeight : TOUCH.toolbarHeight;
    return { wide, tabs, statusHeight, skillHeight, panel: h - TOUCH.toolbarHeight - skillHeight - gap * 2, board: { width: boardWidth, height: Math.max(1, h - statusHeight) }, side: { width: sideWidth, height: h } };
  }
  const buttons = (TOUCH.toolbarHeight + gap) * 2;
  const rest = Math.max(2, h - statusHeight - gap - buttons);
  const panel = Math.min(Math.floor(rest / 2), Math.max(PANEL.panelMin, Math.min(PANEL.panelMax, rest - boardWidth)));
  // スキルの列を高くした分は情報欄から取り、盤面は変えない（GD 246 章）
  return { wide, tabs: true, statusHeight, skillHeight: PHONE.skillHeight, panel: panel - (PHONE.skillHeight - TOUCH.toolbarHeight), board: { width: boardWidth, height: rest - panel }, side: { width: w, height: buttons + panel } };
}

/**
 * 盤面の 1 マスの大きさ。
 * @param {Size} board 盤面の枠（CSS px） @param {number} ratio CSS px あたりのデバイスピクセル @param {number} [scale] 冒険中の画面の表示倍率（ratio に含めておく） @param {boolean} [phone] スマホの配置（LayoutPlan の tabs）か。1 マスを大きくする（GD 251 章）
 * @returns {{ width: number, height: number, cell: number }} どれもデバイスピクセル
 */
export function boardCell(board, ratio, scale = 1, phone = false) {
  const width = Math.max(1, Math.floor(board.width * ratio));
  const height = Math.max(1, Math.floor(board.height * ratio));
  const max = (BOARD_VIEW.maxCellPx * ratio) / SPRITE_SIZE;
  const fit = fitScale(width, height, SPRITE_SIZE, scale > 1 ? BOARD_VIEW.scaledMinCells : BOARD_VIEW.minCells, max);
  return { width, height, cell: SPRITE_SIZE * (phone ? Math.max(fit, Math.min(Math.floor(max), Math.round(fit * PHONE.cellZoom))) : fit) };
}

/**
 * この広さの画面で冒険を始めたときの、盤面の 1 マスの見た目の大きさ（CSS px）。タイトル画面の駒と床をそろえるのに使う。
 * @param {number} width 表示領域の幅（CSS px） @param {number} height @param {number} ratio CSS px あたりのデバイスピクセル
 */
export function runCellPx(width, height, ratio) {
  const scale = uiScale(width, height);
  const { board, tabs } = layoutPlan(width / scale, height / scale);
  return boardCell(board, ratio * scale, scale, tabs).cell / ratio;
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
    position: "relative", display: "flex", boxSizing: "border-box", width: "100%", height: "calc(100 * var(--dvh, 1dvh))", gap, padding: gap, overflow: "hidden",
    color: THEME.text, fontFamily: THEME.font, fontSize: `${LAYOUT.fontSize}px`, lineHeight: "1.35", overflowWrap: "anywhere",
  });
  Object.assign(p.main.style, { display: "flex", flexDirection: "column", flex: "none", overflow: "clip" });
  Object.assign(p.status.style, { flex: "none", overflow: "clip" });
  Object.assign(p.board.style, { flex: "none" });
  Object.assign(p.side.style, { display: "flex", flexDirection: "column", flex: "none", gap, overflow: "clip" });
  for (const part of [p.main, p.status, p.side]) part.style.setProperty("overflow-clip-margin", FOCUS_ROOM); // 端のボタンの選択枠と、指で押せる範囲を切らない
}

/** 8 方向パッドのボタンの大きさ。情報欄に 3 段が入る大きさまで縮める @param {LayoutPlan} plan @returns {number} */
export const padButton = (plan) => Math.max(PHONE.padButton, Math.min(TOUCH.buttonSize, Math.floor((plan.panel - TOUCH.gap * 2) / 3)));

/** CSS の変数を付ける・外す @param {HTMLElement} el @param {boolean} on @param {Record<string, string>} vars */
function setVars(el, on, vars) {
  for (const [name, value] of Object.entries(vars)) {
    if (on) el.style.setProperty(name, value);
    else el.style.removeProperty(name);
  }
}

/**
 * 並べ方を style に反映する。
 * @param {LayoutParts} p
 * @param {LayoutPlan} plan
 */
export function applyLayout(p, plan) {
  p.root.dataset.layout = plan.wide ? "wide" : "tall";
  p.board.dataset.phone = String(plan.tabs); // 盤面の 1 マスの大きさ（ui/board.js）
  p.root.style.flexDirection = plan.wide ? "row" : "column";
  p.main.style.width = `${plan.board.width}px`;
  // スキルのボタンの文字（GD 238 章）: 広い画面では画面上の 12px を下回らせず、5 文字の名前が 1 行に入る大きさにする
  const button = (plan.side.width - TOUCH.gap * (HERO_SKILLS.max - 1)) / HERO_SKILLS.max;
  setVars(p.side, !plan.tabs, { "--read-min": "calc(12 * var(--px, 1px))", "--skill-char": `${(button - SKILL_NAME.frame) / SKILL_NAME.chars}px` });
  p.side.style.setProperty("--skill-pad", "0px");
  // スマホ（GD 246 章）: 小さいボタンの文字も 12px 以上。ログの右端は小さい地図のために空け、1 行だけのときも地図の高さを保つ（GD 253 章）
  const tool = (plan.side.width - TOUCH.gap * (TOOLBAR.length - 1)) / TOOLBAR.length - PHONE.edge;
  setVars(p.side, plan.tabs, { "--small-text": `calc(${PHONE.text} * var(--px, 1px))`, "--skill-height": `${plan.skillHeight}px`, "--pad-button": `${padButton(plan)}px` });
  setVars(p.side, plan.tabs && button - PHONE.edge < PHONE.text * (SKILL_NAME.chars - 1), { "--skill-break": "break-all" });
  setVars(p.side, plan.tabs && tool < PHONE.toolMin, { "--tool-basis": "auto" });
  setVars(p.board, plan.tabs, { "--log-room": `${MAP_VIEW.phoneSize.width + MAP_VIEW.framePx * 2 + MAP_VIEW.phoneGap}px`, "--log-min": `${MAP_VIEW.phoneSize.height}px`, "--objective-width": OBJECTIVE_VIEW.phoneWidth, "--effects-width": OBJECTIVE_VIEW.phoneEffects });
  p.status.style.height = `${plan.statusHeight}px`;
  Object.assign(p.board.style, { width: `${plan.board.width}px`, height: `${plan.board.height}px` });
  Object.assign(p.side.style, { width: `${plan.side.width}px`, height: `${plan.side.height}px` });
}
