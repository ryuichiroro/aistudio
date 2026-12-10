// 常に出すボタン（GD 17.1）と、スマホ用の 8 方向パッド（@kit/input。設定で出すときだけ）。押されたら KeyAction を渡す。描画と入力の受け取りのみ。
import { createPad } from "@kit/input";
import { TOUCH_PAD, TOOLBAR } from "../data/keys.js";
import { THEME, TOUCH, TEXT } from "../data/view.js";

/** @typedef {import("../data/keys.js").KeyAction} KeyAction */

/**
 * ボタンの列を作る。情報パネルの上に置く。
 * @param {(input: KeyAction) => void} onInput
 * @returns {{ element: HTMLElement }}
 */
export function createToolbar(onInput) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "grid", gridTemplateColumns: `repeat(${TOOLBAR.length}, 1fr)`, gap: `${TOUCH.gap}px`, flex: "none" });
  element.dataset.controls = "toolbar";
  element.addEventListener("click", (e) => e.stopPropagation());
  for (const b of TOOLBAR) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = b.label;
    button.dataset.tool = b.input.type;
    const icon = document.createElement("span");
    icon.textContent = b.icon;
    const label = document.createElement("span");
    label.textContent = b.label;
    Object.assign(label.style, { fontSize: "0.68em", whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%" });
    button.append(icon, label);
    Object.assign(button.style, {
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0", minWidth: "0",
      height: `${TOUCH.toolbarHeight}px`, padding: "0", font: "inherit", lineHeight: "1.1", color: THEME.text, background: THEME.panel,
      border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "pointer", userSelect: "none", touchAction: "manipulation",
    });
    button.addEventListener("click", () => onInput(b.input));
    element.append(button);
  }
  return { element };
}

/**
 * 8 方向パッド（中央は足踏み）。表示するかは使う側が決める（element.style.display）。
 * @param {(input: KeyAction) => void} onInput
 * @returns {{ element: HTMLElement }}
 */
export function createTouchPad(onInput) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "none", justifyContent: "center", marginTop: "0.4em", flex: "none" });
  element.dataset.controls = "pad";
  element.addEventListener("click", (e) => e.stopPropagation());
  const pad = createPad(TOUCH_PAD, {});
  pad.buttons.forEach((b) => Object.assign(b.style, {
    width: `${TOUCH.buttonSize}px`, height: `${TOUCH.buttonSize}px`, fontFamily: "inherit", fontSize: "1.3em", padding: "0",
    color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.buttonRadius}px`, userSelect: "none",
  }));
  pad.element.style.gap = `${TOUCH.gap}px`;
  pad.subscribe(onInput);
  element.append(pad.element);
  return { element };
}

/**
 * 設定画面に入れる「8 方向パッド: 表示 / 非表示」の行。
 * @param {() => void} onToggle
 * @returns {{ element: HTMLElement, update: (showPad: boolean) => void }}
 */
export function createPadSettingRow(onToggle) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", alignItems: "center", gap: "8px" });
  const name = document.createElement("span");
  name.textContent = TEXT.padSetting;
  Object.assign(name.style, { flex: "1", color: THEME.text });
  const button = document.createElement("button");
  button.type = "button";
  Object.assign(button.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
    minWidth: "5em", minHeight: "44px", padding: "0 10px", cursor: "pointer", touchAction: "manipulation",
  });
  button.addEventListener("click", onToggle);
  element.append(name, button);
  return { element, update: (showPad) => { button.textContent = TEXT.padState(showPad); } };
}
