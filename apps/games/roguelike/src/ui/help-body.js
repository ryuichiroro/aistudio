// 遊び方の章の中身（GD 230 章）: 見出しと短い文、操作の一覧。大きさと並べ方は help.css。描画のみ。
import { CONTROLS, CONTROLS_TEXT, keyName } from "../data/guide-controls.js";
import { createHelpMark } from "./help-marks.js";
import { setKeyText } from "./key-text.js";
import { phrases } from "./phrase.js";

/** @typedef {import("../data/guide-controls.js").Step} Step */

/** @param {string} tag @param {string} className @param {...(HTMLElement | string)} children @returns {HTMLElement} */
export function el(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

/** 折り返す文 @param {string} tag @param {string} className @param {string} text */
function words(tag, className, text) {
  const element = el(tag, className);
  setKeyText(element, phrases(text));
  return element;
}

/** 章の中身 @param {readonly import("../data/guide.js").GuideItem[]} items @returns {HTMLElement} */
export function createItems(items) {
  return el("div", "help-items", ...items.map(({ title, lines }) => el("section", "help-item", words("h3", "help-name", title), el("ul", "help-lines", ...lines.map((line) => {
    if (typeof line === "string") return words("li", "", line);
    const name = el("span", "help-term", ...(line.mark ? [createHelpMark(line.mark)] : []), words("b", "", line.name));
    return el("li", line.mark ? "help-marked" : "", name, words("span", "", line.text));
  })))));
}

/** キー 1 つの枠 @param {string} code */
const cap = (code) => { const key = el("kbd", "help-key", keyName(code)); key.dataset.code = code; return key; };

/** @param {Step} step @returns {HTMLElement} */
function stepView({ keys = [], range, head, text }) {
  const caps = range ? [cap(keys[0]), CONTROLS_TEXT.to, cap(keys[keys.length - 1])] : keys.map(cap);
  return el("span", "help-step", ...(head ? [words("span", "help-word", head)] : []), ...caps, ...(text ? [words("span", "help-word", text)] : []));
}

/** 押し方: 「または」は枠の外の小さい字、「続けて」は矢印つきで書き分ける @param {readonly (readonly Step[])[]} ways @returns {HTMLElement} */
function waysView(ways) {
  return el("div", "help-ways", ...ways.map((steps, i) => el("span", "help-way", ...(i > 0 ? [el("span", "help-or", CONTROLS_TEXT.or)] : []),
    ...steps.flatMap((step, n) => {
      const more = n > 0 && !(step.keys && steps[n - 1].range); // 番号キーの続き（- と =）は、同じまとまりとして並べる
      return [...(more ? [el("span", "help-then", `→ ${CONTROLS_TEXT.then}`)] : []), stepView(step)];
    }))));
}

/** 操作の一覧 @param {import("../data/guide-controls.js").Device} device @param {HTMLElement} devices 端末の切り替え @returns {HTMLElement} */
export function createControls(device, devices) {
  const { lead, tips, groups } = CONTROLS[device];
  const top = el("div", "help-lead", el("div", "help-lead-line", el("b", "help-lead-name", CONTROLS_TEXT.lead), ...lead.map(stepView)), ...tips.map((t) => words("div", "help-note", t)));
  return el("div", "help-controls", el("div", "help-top", devices, top), el("div", "help-groups", ...groups.map(({ title, operations }) => el("section", "help-group", words("h3", "help-name", title),
    ...operations.map(({ name, ways, note }) => el("div", "help-op", words("div", "help-op-name", name), waysView(ways), ...(note ? [words("div", "help-note", note)] : [])))))));
}
