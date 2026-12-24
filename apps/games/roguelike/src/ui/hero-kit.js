// 主人公の特性・専用技・弱点の行（GD 249 章）。短い 1 行を出し、押すと全文を開く。選ぶ画面とステータスで共通。描画のみ。
import { BUTTON } from "../data/design.js";
import { HERO_KIT_TEXT as T } from "../data/heroes.js";
import { THEME } from "../data/view.js";
import { createButton } from "./button.js";
import { setPhrases } from "./phrase.js";

/**
 * @param {Readonly<import("../data/heroes.js").HeroKit>} kit
 * @returns {HTMLElement}
 */
export function heroKitRows(kit) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "grid", gap: "var(--space-sm)" });
  element.append(
    row(T.trait, kit.trait.name, kit.trait.brief, kit.trait.text),
    row(T.skill, kit.skill.name, kit.brief, T.skillText(kit.skill)),
    row(T.weak, "", kit.weak.brief, kit.weak.text),
  );
  if (kit.note) {
    const note = setPhrases(document.createElement("div"), kit.note);
    Object.assign(note.style, { color: THEME.muted, fontSize: "var(--text-sm)" });
    element.append(note);
  }
  return element;
}

/** @param {string} label @param {string} name @param {string} brief @param {string} full @returns {HTMLElement} */
function row(label, name, brief, full) {
  const mark = span(T.more, BUTTON.note);
  const text = setPhrases(document.createElement("div"), full);
  Object.assign(text.style, { display: "none", marginTop: "var(--space-xs)", color: BUTTON.note, fontSize: "var(--text-sm)", fontWeight: "normal" });
  const button = createButton("", () => {
    const open = text.style.display === "none";
    text.style.display = open ? "block" : "none";
    mark.textContent = open ? T.less : T.more;
    button.setAttribute("aria-expanded", String(open));
  }, { layout: "card", sound: "cursor" });
  button.setAttribute("aria-expanded", "false");
  button.dataset.heroKit = label;
  Object.assign(button.style, { width: "100%", fontWeight: "normal" });
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", alignItems: "baseline", gap: "var(--space-md)" });
  const title = span(name || brief, THEME.strong);
  Object.assign(title.style, { flex: "1", minWidth: "0", fontWeight: name ? "bold" : "normal" });
  const tag = span(label, THEME.accent);
  Object.assign(tag.style, { flex: "none", width: "3.4em", fontSize: "0.86em" });
  head.append(tag, title, mark);
  button.append(head);
  if (name) {
    const note = document.createElement("div");
    note.textContent = brief;
    button.append(note);
  }
  button.append(text);
  return button;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function span(text, color) {
  const el = document.createElement("span");
  el.textContent = text;
  el.style.color = color;
  return el;
}
