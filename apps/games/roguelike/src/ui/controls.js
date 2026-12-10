// スマホ用の操作: 仮想 8 方向パッド（@kit/input）と画面ボタン。押されたら KeyAction を渡す。描画と入力の受け取りのみ。
import { createPad } from "@kit/input";
import { TOUCH_PAD, TOUCH_BUTTONS } from "../data/keys.js";
import { THEME, TOUCH } from "../data/view.js";

/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/**
 * パッドとボタンを横に並べた要素を作る。表示するかは使う側が決める（element.style.display）。
 * @param {(input: KeyAction) => void} onInput
 * @returns {{ element: HTMLElement }}
 */
export function createTouchControls(onInput) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", gap: "12px", alignItems: "flex-start", justifyContent: "center", marginTop: "0.4em" });
  element.dataset.controls = "touch";
  element.addEventListener("click", (e) => e.stopPropagation());

  const pad = createPad(TOUCH_PAD, {});
  const buttons = createPad(TOUCH_BUTTONS, { repeatDelay: 0 });
  const rows = TOUCH_BUTTONS.length;
  const padHeight = TOUCH_PAD.length * TOUCH.buttonSize + (TOUCH_PAD.length - 1) * TOUCH.gap;
  pad.buttons.forEach((b) => style(b, TOUCH.buttonSize, TOUCH.buttonSize, "1.3em"));
  buttons.buttons.forEach((b) => style(b, TOUCH.buttonWidth, (padHeight - (rows - 1) * TOUCH.gap) / rows, "0.95em"));
  buttons.element.style.gap = pad.element.style.gap = `${TOUCH.gap}px`;
  pad.subscribe(onInput);
  buttons.subscribe(onInput);
  element.append(pad.element, buttons.element);
  return { element };
}

/**
 * @param {HTMLButtonElement} b
 * @param {number} width px
 * @param {number} height px
 * @param {string} fontSize
 */
function style(b, width, height, fontSize) {
  Object.assign(b.style, {
    width: `${width}px`, height: `${height}px`, fontFamily: "inherit", fontSize, padding: "0",
    color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.buttonRadius}px`, userSelect: "none",
  });
}
