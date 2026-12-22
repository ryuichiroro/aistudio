// 図鑑の画面の部品（GD 31・69 章）: ボタン・絵・一覧のカード。モンスターのページとアイテムのページで共有する。
import { THEME } from "../data/view.js";
import { DEX_TEXT } from "../data/dex.js";
import { dotScale, makePixelated, spriteCanvas } from "./sprite-cache.js";

/** 一覧の絵の倍率と、詳しいページの絵の倍率 */
export const LIST_SCALE = 3;
export const DETAIL_SCALE = 6;

/**
 * ボタンを作る。
 * @param {string} label
 * @param {() => void} onClick
 * @param {"cursor" | "cancel" | "confirm"} [sound]
 * @returns {HTMLButtonElement}
 */
export function button(label, onClick, sound = "confirm") {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.choiceSound = sound;
  b.textContent = label;
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "0 12px", minHeight: "40px", cursor: "pointer",
  });
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  return b;
}

/**
 * ドット絵（silhouette なら 1 色の影にする）。
 * @param {readonly string[]} rows
 * @param {import("@kit/pixel").Palette} palette
 * @param {boolean} silhouette
 * @param {number} scale
 * @returns {HTMLCanvasElement}
 */
export function dexPicture(rows, palette, silhouette, scale) {
  const colors = silhouette ? Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, v === null ? null : THEME.border])) : palette;
  const src = spriteCanvas(rows, colors, dotScale(rows, scale));
  const canvas = document.createElement("canvas");
  canvas.width = src.width;
  canvas.height = src.height;
  /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d")).drawImage(src, 0, 0);
  makePixelated(canvas);
  return canvas;
}

/** 一覧の格子 @returns {HTMLElement} */
export function dexGrid() {
  const grid = document.createElement("div");
  Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: "8px" });
  return grid;
}

/**
 * 一覧のカード。まだ見つけていないものは名前を ？？？ にして、押せない。
 * @param {HTMLElement} picture
 * @param {string} name
 * @param {boolean} seen
 * @param {() => void} onOpen
 * @param {string} [color] 名前の色
 * @returns {HTMLElement}
 */
export function dexCard(picture, name, seen, onOpen, color = THEME.text) {
  const card = document.createElement("div");
  card.setAttribute("role", "button");
  card.setAttribute("aria-disabled", String(!seen));
  card.tabIndex = 0;
  Object.assign(card.style, {
    display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", padding: "6px 2px", fontSize: "0.85em", textAlign: "center",
    border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: seen ? "pointer" : "default",
  });
  const label = document.createElement("div");
  label.textContent = DEX_TEXT.itemName(name, seen);
  label.style.color = seen ? color : THEME.disabled;
  card.append(picture, label);
  if (seen) card.addEventListener("click", onOpen);
  return card;
}

/**
 * 詳しいページの本文。
 * @param {readonly string[]} lines
 * @returns {HTMLElement}
 */
export function dexBody(lines) {
  const body = document.createElement("div");
  Object.assign(body.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
  body.textContent = lines.join("\n");
  return body;
}
