// 常に出すボタン（GD 17.1）と、スマホ用の 8 方向パッド（@kit/input。設定で出すときだけ）。押されたら KeyAction を渡す。描画と入力の受け取りのみ。
import { createPad } from "@kit/input";
import { TOUCH_PAD, TOOLBAR } from "../data/keys.js";
import { THEME, TOUCH, TEXT } from "../data/view.js";
import { footNeedsAttention, hasFootItem } from "../input/foot.js";

/** @typedef {import("../data/keys.js").KeyAction} KeyAction */
/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * ボタンの列を作る。情報パネルの上に置く。足元のボタンはアイテムの上にいるときだけ出し、持ち物がいっぱいなら目立たせる（GD 26.2・26.3）。
 * @param {(input: KeyAction) => void} onInput
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
export function createToolbar(onInput) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", gap: `${TOUCH.gap}px`, flex: "none" });
  /** @type {HTMLButtonElement[]} アイテムの上にいるときだけ出すボタン */
  const footButtons = [];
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
      display: "flex", flex: "1 1 0", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0", minWidth: "0",
      height: `${TOUCH.toolbarHeight}px`, padding: "0", font: "inherit", lineHeight: "1.1", color: THEME.text, background: THEME.panel,
      border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "pointer", userSelect: "none", touchAction: "manipulation",
    });
    button.addEventListener("click", () => onInput(b.input));
    if (b.footOnly) footButtons.push(button);
    element.append(button);
  }
  return {
    element,
    update(state) {
      const show = hasFootItem(state);
      const loud = footNeedsAttention(state);
      for (const b of footButtons) {
        b.style.display = show ? "flex" : "none";
        b.style.borderColor = loud ? THEME.accent : THEME.border;
        b.style.color = loud ? THEME.accent : THEME.text;
      }
    },
  };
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
  return createToggleRow(TEXT.padSetting, TEXT.padState, onToggle);
}

/**
 * 設定画面に入れる「名前: 状態」の行（押すと切り替える）。
 * @param {string} label
 * @param {(on: boolean) => string} stateText
 * @param {() => void} onToggle
 * @returns {{ element: HTMLElement, update: (on: boolean) => void }}
 */
export function createToggleRow(label, stateText, onToggle) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", alignItems: "center", gap: "8px" });
  const name = document.createElement("span");
  name.textContent = label;
  Object.assign(name.style, { flex: "1", color: THEME.text });
  const button = document.createElement("button");
  button.type = "button";
  Object.assign(button.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
    minWidth: "5em", minHeight: "44px", padding: "0 10px", cursor: "pointer", touchAction: "manipulation",
  });
  button.addEventListener("click", onToggle);
  element.append(name, button);
  return { element, update: (on) => { button.textContent = stateText(on); } };
}
