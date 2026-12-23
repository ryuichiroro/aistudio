// 主人公のステータスのパッシブの表（GD 235 章）: 広い画面は 1 つ 1 行、狭い画面は 1 つ 2 行。全文は、行に乗せる・押す・キーで選ぶと出る。中身は ui/sheet-text.js の passiveRows。描画のみ。
import { PLAY_TEXT } from "../data/play-text.js";
import { PASSIVE_TABLE, THEME } from "../data/view.js";
import { phrases } from "./phrase.js";

/** @typedef {import("./sheet-text.js").PassiveRow} PassiveRow */

/**
 * 表を作る（1 つもなければ、その旨の文）。
 * @param {readonly PassiveRow[]} rows
 * @param {import("@kit/tooltip").Tooltip} tooltip 説明の全文
 * @param {boolean} narrow 1 つを 2 行に分けるか（スマホ）
 * @returns {HTMLElement}
 */
export function createPassiveTable(rows, tooltip, narrow) {
  const el = document.createElement("div");
  el.dataset.passives = String(rows.length);
  if (rows.length === 0) {
    el.textContent = PLAY_TEXT.passiveNone;
    el.style.color = THEME.muted;
    return el;
  }
  el.append(...rows.map((r, i) => {
    const row = createRow(r, narrow);
    if (i > 0) row.style.borderTop = `1px solid ${THEME.border}`;
    tooltip.attach(row, () => phrases(r.tip), { press: true, keepWords: true });
    return row;
  }));
  return el;
}

/** @param {PassiveRow} r @param {boolean} narrow @returns {HTMLElement} */
function createRow(r, narrow) {
  const row = document.createElement("div");
  row.dataset.passive = r.id;
  row.tabIndex = 0;
  row.setAttribute("role", "button");
  row.setAttribute("aria-label", r.tip);
  row.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    row.click();
  });
  const { columns, narrowColumns } = PASSIVE_TABLE;
  Object.assign(row.style, {
    display: "grid", gridTemplateColumns: narrow ? narrowColumns : columns, alignItems: "center", columnGap: "var(--space-md)",
    padding: narrow ? "var(--space-sm) 0" : "var(--space-xs) 0", cursor: "help", whiteSpace: "nowrap", touchAction: "manipulation",
  });
  const name = text(r.name, { color: THEME.strong, fontWeight: "bold" });
  const short = text(r.short, { fontSize: "var(--text-sm)" });
  const total = text(r.total, { color: THEME.success, fontWeight: "bold", textAlign: "right" });
  short.dataset.short = "";
  total.dataset.total = "";
  const count = text(r.mark, { textAlign: "right" });
  if (narrow) {
    const right = text("", { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "var(--space-md)" });
    right.append(pips(r), count);
    row.append(name, right, short, total);
  } else row.append(name, short, total, pips(r), count);
  return row;
}

/** 重ねた数の四角の印: 重ねた分は塗り、残りは枠だけ @param {PassiveRow} r @returns {HTMLElement} */
function pips(r) {
  const el = text("", { display: "flex", gap: "3px" });
  el.setAttribute("aria-hidden", "true"); // 数が隣にある
  el.append(...Array.from({ length: r.max }, (_, i) => text("", {
    width: PASSIVE_TABLE.pip, height: PASSIVE_TABLE.pip, boxSizing: "border-box", border: `1px solid ${i < r.count ? THEME.accent : THEME.muted}`, background: i < r.count ? THEME.accent : "transparent",
  })));
  return el;
}

/** @param {string} content @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function text(content, style) {
  const el = document.createElement("span");
  el.textContent = content;
  Object.assign(el.style, style);
  return el;
}
