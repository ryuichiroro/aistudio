// 能力の変化の表（GD 35.1）: 1 つの能力を 1 行にし、名前・前・矢印・後・増えた分の列をそろえる。途中で折り返さない。描画のみ。
import { PLAY_TEXT as T } from "../data/play-text.js";
import { THEME } from "../data/view.js";

/** @typedef {{ label: string, before: number, after: number }} StatChange */

/** 1 行の列の数（名前・前・矢印・後・増えた分） */
export const STAT_COLUMNS = 5;

/**
 * 1 行の、列ごとの文字。変わらない能力は、今の値だけを後の列に出す。
 * @param {StatChange} change
 * @returns {string[]} STAT_COLUMNS 個
 */
export function statCells({ label, before, after }) {
  return before === after ? [label, "", "", String(after), ""] : [label, String(before), T.arrow, String(after), T.gain(after - before)];
}

/**
 * 1 行のマス（列ごとの要素）。増えた分は緑、減った分は赤、変わらない能力は薄い色。
 * @param {StatChange} change
 * @returns {HTMLElement[]} STAT_COLUMNS 個
 */
export function statRow(change) {
  const { before, after } = change;
  return statCells(change).map((text, i) => {
    const cell = document.createElement("span");
    cell.textContent = text;
    Object.assign(cell.style, { whiteSpace: "nowrap", textAlign: i > 0 ? "right" : "left", ...(i === 0 ? {} : { fontWeight: "bold" }) });
    if (before === after) cell.style.color = THEME.muted;
    else if (i === 0) cell.style.color = THEME.muted;
    else if (i === 3) cell.style.color = THEME.strong;
    else if (i === STAT_COLUMNS - 1) Object.assign(cell.style, { color: after > before ? THEME.success : THEME.danger });
    return cell;
  });
}

/**
 * 表を作る。
 * @param {readonly StatChange[]} changes
 * @returns {HTMLElement}
 */
export function createStatChanges(changes) {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "grid", gridTemplateColumns: `repeat(${STAT_COLUMNS}, max-content)`, columnGap: "8px", rowGap: "2px" });
  el.append(...changes.flatMap(statRow));
  return el;
}

/**
 * 表を 2 つに分けて横に並べる。入らない幅では下へ折り返す。
 * @param {readonly StatChange[]} changes
 * @returns {HTMLElement}
 */
export function createStatPair(changes) {
  const el = document.createElement("div");
  el.dataset.stats = "";
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", alignItems: "flex-start", columnGap: "12px", rowGap: "2px" });
  const half = Math.ceil(changes.length / 2);
  el.append(createStatChanges(changes.slice(0, half)), createStatChanges(changes.slice(half)));
  return el;
}
