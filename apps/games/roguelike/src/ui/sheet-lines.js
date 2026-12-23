// ステータス画面の行: 項目名と数字、スキルとパッシブの一覧（GD 234 章）。文は ui/sheet-text.js。描画のみ。
import { THEME } from "../data/view.js";
import { numText } from "./num-text.js";

/** 文の行 @param {string[]} text @returns {HTMLElement} */
export function lines(text) {
  const el = document.createElement("div");
  el.style.whiteSpace = "pre-wrap";
  el.textContent = text.join("\n");
  return el;
}

/** すき間を空けずに縦に並べる @param {...HTMLElement} parts @returns {HTMLElement} */
export function stack(...parts) {
  const el = document.createElement("div");
  el.append(...parts);
  return el;
}

/** 仲間のカードの下の行。1 行目は EXP @param {string[]} text @returns {HTMLElement} */
export const allyLines = ([exp, ...rest]) => stack(numLines([exp]), lines(rest));

/** 項目名と数字の行 @param {string[]} text @returns {HTMLElement} */
export function numLines(text) {
  const el = lines([]);
  el.append(...text.map((t) => {
    const row = document.createElement("div");
    row.append(...t.split("　").flatMap((part, i) => { // 項目名と数字の間では折り返さない
      const item = numText(part);
      Object.assign(item.style, { display: "inline-block", maxWidth: "100%" });
      return i > 0 ? ["　", item] : [item];
    }));
    return row;
  }));
  return el;
}

/** スキルとパッシブの一覧: 見出しは灰色、行の初めの名前は太字 @param {string[]} text @returns {HTMLElement} */
export function skillLines(text) {
  const el = lines([]);
  el.append(...text.map((t) => {
    const row = document.createElement("div");
    const name = /^　[^（]+(?=（)/.exec(t)?.[0];
    if (!name) { row.textContent = t; if (!t.startsWith("　")) row.style.color = THEME.muted; return row; }
    const strong = document.createElement("span");
    strong.textContent = name;
    Object.assign(strong.style, { color: THEME.strong, fontWeight: "bold" });
    row.append(strong, t.slice(name.length));
    return row;
  }));
  return el;
}
