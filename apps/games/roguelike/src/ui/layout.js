// 画面の並べ方: 横長なら盤面の右に、縦長なら盤面の下に情報パネル。表示領域いっぱいに広げ、ページはスクロールさせない。
import { THEME, LAYOUT } from "../data/view.js";

/**
 * @typedef {object} LayoutParts
 * @property {HTMLElement} root 全体（表示領域いっぱい）
 * @property {HTMLElement} main 盤面の列（ステータス・仲間の HP・盤面）
 * @property {HTMLElement} board 盤面の枠（残りの高さいっぱい）
 * @property {HTMLElement} side 情報パネル
 * @property {HTMLElement} scroll 情報パネルの中でスクロールする部分（ログ・持ち物・仲間・説明）
 * @property {HTMLElement} controls 情報パネルの下に固定するタッチ操作
 */

/**
 * 決まった部分の style を付ける。並べ方を変えるのは apply。
 * @param {LayoutParts} p
 */
export function initLayout(p) {
  const html = document.documentElement;
  Object.assign(html.style, { height: "100%" });
  Object.assign(document.body.style, { margin: "0", height: "100%", overflow: "hidden", background: THEME.background });
  const gap = `${LAYOUT.gap}px`;
  Object.assign(p.root.style, {
    position: "relative", display: "flex", boxSizing: "border-box", width: "100%", height: "100dvh", gap, padding: gap,
    color: THEME.text, fontFamily: THEME.font, fontSize: `${LAYOUT.fontSize}px`, lineHeight: "1.35",
  });
  Object.assign(p.main.style, { display: "flex", flexDirection: "column", minWidth: "0", minHeight: "0" });
  Object.assign(p.board.style, { flex: "1 1 0" });
  Object.assign(p.side.style, { display: "flex", flexDirection: "column", gap, minWidth: "0", minHeight: "0", overflow: "hidden" });
  Object.assign(p.scroll.style, { display: "flex", flexDirection: "column", gap, flex: "1 1 auto", minHeight: "0", overflowY: "auto" });
  p.controls.style.flex = "none";
}

/**
 * 表示領域の縦横比で並べ方を決めて style を変える。
 * @param {LayoutParts} p
 * @returns {"wide" | "tall"}
 */
export function applyLayout(p) {
  const { clientWidth: w, clientHeight: h } = document.documentElement;
  const wide = w >= h * LAYOUT.wideRatio;
  p.root.dataset.layout = wide ? "wide" : "tall";
  p.root.style.flexDirection = wide ? "row" : "column";
  if (wide) {
    Object.assign(p.main.style, { flex: "1 1 0", minHeight: "0" });
    Object.assign(p.side.style, { flex: `0 0 ${Math.min(LAYOUT.sideWidth, Math.floor(w * LAYOUT.sideMaxRatio))}px` });
  } else {
    Object.assign(p.main.style, { flex: "1 1 auto", minHeight: `${LAYOUT.minBoardRatio * 100}%` });
    Object.assign(p.side.style, { flex: "0 1 auto" });
  }
  return wide ? "wide" : "tall";
}
