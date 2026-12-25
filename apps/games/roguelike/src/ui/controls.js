// 常に出すボタン（GD 17.1）と、スマホ用の 8 方向パッド（@kit/input。設定で出すときだけ）。押されたら KeyAction を渡す。描画と入力の受け取りのみ。
import { createPad } from "@kit/input";
import { createSpriteCanvas } from "@kit/pixel";
import { ICON_PALETTE, UI_ICONS } from "../data/ui-icons.js";
import { TOUCH_PAD, TOOLBAR } from "../data/keys.js";
import { createButton, setCurrent } from "./button.js";
import { THEME, TOUCH } from "../data/view.js";
import { footNeedsAttention, hasFoot } from "../input/foot.js";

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
    const button = createButton("", () => onInput(b.input), { layout: "tool", ...(["attack", "wait"].includes(b.input.type) ? { sound: "cursor" } : {}) }); // 攻撃と足踏みは決定ではない
    button.title = b.label;
    button.dataset.tool = b.input.type;
    const icon = createSpriteCanvas(UI_ICONS[b.icon], ICON_PALETTE, 4); // 表示倍率を掛けてもぼやけないように、大きめに描いて縮める
    icon.setAttribute("aria-hidden", "true");
    Object.assign(icon.style, { width: "12px", height: "12px", flex: "none", marginBottom: "2px" });
    const label = document.createElement("span");
    label.textContent = b.label;
    Object.assign(label.style, { fontSize: "max(0.68em, var(--small-text, 0px))", whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%" });
    button.append(icon, label);
    Object.assign(button.style, {
      display: "flex", flex: "1 1 var(--tool-basis, 0px)", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0", minWidth: "0",
      height: `${TOUCH.toolbarHeight}px`, lineHeight: "1", userSelect: "none",
    });
    if (b.footOnly) footButtons.push(button);
    element.append(button);
  }
  return {
    element,
    update(state) {
      const show = hasFoot(state);
      const loud = footNeedsAttention(state);
      for (const b of footButtons) {
        b.style.display = show ? "flex" : "none";
        setCurrent(b, loud);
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
  Object.assign(element.style, { display: "none", justifyContent: "center", alignItems: "center", flex: "none" });
  element.dataset.controls = "pad";
  element.addEventListener("click", (e) => e.stopPropagation());
  const pad = createPad(TOUCH_PAD, {});
  pad.buttons.forEach((b) => Object.assign(b.style, {
    width: `var(--pad-button, ${TOUCH.buttonSize}px)`, height: `var(--pad-button, ${TOUCH.buttonSize}px)`, fontFamily: "inherit", fontSize: "1.3em", padding: "0",
    color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.buttonRadius}px`, userSelect: "none",
  }));
  const cells = TOUCH_PAD.flat();
  pad.buttons.forEach((b, i) => {
    b.dataset.choiceSound = "none";
    b.addEventListener("click", (e) => { if (e.detail === 0) onInput(cells[i].input); });
  });
  pad.element.style.gap = `${TOUCH.gap}px`;
  pad.subscribe(onInput);
  element.append(pad.element);
  return { element };
}
