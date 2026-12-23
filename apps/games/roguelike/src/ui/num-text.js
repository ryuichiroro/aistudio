// 項目名と数字の並んだ文（「攻撃 47 (+15)」など）を、項目名は灰色、数字は太い白、補正は緑と赤に分けて出す（GD 234 章）。描画のみ。
import { THEME } from "../data/view.js";

/** @typedef {{ text: string, kind: "label" | "number" | "up" | "down" }} NumPart */

/**
 * 文を部分に分ける。続けて並べると元の文に戻る。
 * @param {string} text
 * @returns {NumPart[]}
 */
export function numParts(text) {
  /** @type {NumPart[]} */
  const parts = [];
  let end = 0;
  for (const m of text.matchAll(/\([+−]\d+\)|\d[\d,.:/]*%?/g)) {
    if (m.index > end) parts.push({ text: text.slice(end, m.index), kind: "label" });
    parts.push({ text: m[0], kind: m[0].startsWith("(") ? (m[0][1] === "+" ? "up" : "down") : "number" });
    end = m.index + m[0].length;
  }
  if (end < text.length) parts.push({ text: text.slice(end), kind: "label" });
  return parts;
}

const COLORS = Object.freeze({ label: THEME.muted, number: THEME.strong, up: THEME.success, down: THEME.danger });

/**
 * 要素の中身を、数字を目立たせた文にする。同じ文なら何もしない。
 * @template {HTMLElement} T
 * @param {T} el @param {string} text @param {string} [number] 数字の色（危険な HP など）
 * @returns {T}
 */
export function setNumText(el, text, number = COLORS.number) {
  const key = `${number} ${text}`;
  if (el.dataset.num === key) return el;
  el.dataset.num = key;
  el.textContent = "";
  el.append(...numParts(text).map((p) => {
    const span = document.createElement("span");
    span.textContent = p.text;
    span.style.color = p.kind === "number" ? number : COLORS[p.kind];
    if (p.kind !== "label") span.style.fontWeight = "bold";
    return span;
  }));
  return el;
}

/** 数字を目立たせた文の span @param {string} text @param {string} [number] @returns {HTMLElement} */
export const numText = (text, number) => setNumText(document.createElement("span"), text, number);
