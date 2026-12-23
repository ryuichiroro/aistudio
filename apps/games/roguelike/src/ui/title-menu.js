// タイトルのメニューの並び・カーソル・大きさの計算（GD 247 章）。DOM を使わない。
import { TITLE_MENU as M } from "../data/title.js";

/** @typedef {"resume" | "start" | "companions" | "help" | "settings"} TitleMenuId */
/** credits は画面の下、hero はロゴの下の名前と称号 @typedef {TitleMenuId | "credits" | "hero"} TitleItemId */

/** 大きいボタンの並び。続きがなければ「続きから」は出さない @param {boolean} resumable @returns {TitleMenuId[]} */
export function titleMenuItems(resumable) {
  return [...(resumable ? /** @type {const} */ (["resume"]) : []), "start", "companions", "help", "settings"];
}

/**
 * 上下キーで移る先。大きいボタン・クレジット・名前と称号（出ているとき）の順で、端では反対の端へ回る。
 * @param {TitleItemId} current @param {-1 | 1} step @param {boolean} resumable @param {boolean} titled 名前と称号が出ているか
 * @returns {TitleItemId}
 */
export function titleMenuStep(current, step, resumable, titled) {
  /** @type {TitleItemId[]} */
  const items = [...titleMenuItems(resumable), "credits", ...(titled ? /** @type {const} */ (["hero"]) : [])];
  return items[(items.indexOf(current) + step + items.length) % items.length];
}

/**
 * ボタンを 1 列か、一番上だけ横いっぱいの 2 列に置き、画面の高さに合わせて行と余白を縮める。
 * @param {number} height @param {boolean} compact 2 列か @param {number} count 大きいボタンの数
 */
export function titleMenuLayout(height, compact, count) {
  const { share, row: maxRow } = compact ? M.compact : M.wide;
  const rows = compact ? 1 + Math.ceil((count - 1) / 2) : count;
  const padding = Math.min(M.padding, Math.floor(height * 0.017));
  const gap = Math.min(M.gap, Math.floor(height * 0.011));
  const extra = Math.min(M.extra, Math.floor(height * 0.016));
  const spacing = padding * 2 + gap * (rows - 1) + 2;
  const row = Math.max(1, Math.min(maxRow, Math.floor((Math.floor(height * share) - spacing - extra) / rows)));
  return { row, primary: row + extra, padding, gap, font: Math.min(M.maxFont, row * M.font), height: rows * row + extra + spacing };
}
