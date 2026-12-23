// ステータス画面の部分: 見出しつきの段、項目名と数字の行、仲間のスキルの一覧（GD 234・235 章）。パッシブの表は ui/passive-table.js、文は ui/sheet-text.js。描画のみ。
import { TEXT, THEME } from "../data/view.js";
import { numText } from "./num-text.js";
import { setPhrases } from "./phrase.js";

/** 文の行 @param {string[]} text @returns {HTMLElement} */
export function lines(text) {
  const el = document.createElement("div");
  el.style.whiteSpace = "pre-wrap";
  el.textContent = text.join("\n");
  return el;
}

/** 見出し（金の文字と下線）と中身の段 @param {string} title @param {...HTMLElement} parts @returns {HTMLElement} */
export function section(title, ...parts) {
  const el = document.createElement("section");
  const head = document.createElement("div");
  head.textContent = title;
  head.setAttribute("role", "heading");
  head.setAttribute("aria-level", "3");
  Object.assign(head.style, { color: THEME.accent, fontWeight: "bold", borderBottom: `1px solid ${THEME.accent}`, marginBottom: "var(--space-xs)" });
  el.dataset.sheetSection = title;
  el.append(head, ...parts);
  return el;
}

/** 語の途中で折り返さない文の行 @param {string[]} text @returns {HTMLElement} */
export function phraseLines(text) {
  const el = document.createElement("div");
  el.append(...text.map((t) => setPhrases(document.createElement("div"), t)));
  return el;
}

/** 仲間のカードの下の行。1 行目は EXP @param {string[]} text @returns {HTMLElement} */
export function allyLines([exp, ...rest]) {
  const el = document.createElement("div");
  el.append(numLines([exp]), lines(rest));
  return el;
}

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

/**
 * 仲間のスキルの一覧: 1 行目は名前と「使える」か「あと 3」（特性にはない）、2 行目から説明。
 * @param {readonly import("./card-model.js").CardSkill[]} skills
 * @returns {HTMLElement}
 */
export function skillRows(skills) {
  const el = document.createElement("div");
  el.append(...skills.map((s, i) => {
    const row = document.createElement("div");
    const head = document.createElement("div");
    const name = document.createElement("span");
    name.textContent = s.title;
    Object.assign(name.style, { color: THEME.strong, fontWeight: "bold" });
    const state = document.createElement("span");
    state.textContent = s.cd === null ? "" : s.cd > 0 ? TEXT.skillCooldown(s.cd) : TEXT.sheetSkillReady;
    Object.assign(state.style, { color: s.cd ? THEME.danger : THEME.success, whiteSpace: "nowrap" });
    Object.assign(head.style, { display: "flex", justifyContent: "space-between", gap: "var(--space-md)" });
    head.append(name, state);
    row.dataset.skillRow = s.title;
    Object.assign(row.style, { padding: "var(--space-xs) 0", borderTop: i > 0 ? `1px solid ${THEME.border}` : "" });
    const desc = setPhrases(document.createElement("div"), s.desc);
    desc.style.fontSize = "var(--text-sm)";
    row.append(head, desc);
    return row;
  }));
  if (skills.length === 0) el.textContent = TEXT.sheetNoSkills;
  return el;
}
