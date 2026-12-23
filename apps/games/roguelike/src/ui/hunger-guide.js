// 満腹度が初めて 50% を切ったときの案内の窓（GD 236 章）。描画のみ。
import { Z } from "../data/design.js";
import { HUNGER_GUIDE as G, HUNGER_GUIDE_TEXT as T } from "../data/hunger-mind.js";
import { THEME } from "../data/view.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";

/** @typedef {import("../input/hunger.js").HungerGuide} HungerGuide */

/** 窓に出す文 @param {HungerGuide} guide @returns {string[]} */
export const hungerGuideLines = ({ food }) => [T.body, T.empty, food ? T.food(food.name, food.amount) : T.noFood];

/**
 * 窓を作る。
 * @param {(open: boolean) => void} onClose open は続けて持ち物を開くか
 * @returns {{ element: HTMLElement, update: (guide: HungerGuide | null) => void }}
 */
export function createHungerGuideDialog(onClose) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.window, boxSizing: "border-box",
    width: "max-content", maxWidth: `min(calc(92 * var(--vw, 1vw)), ${G.width}px)`, maxHeight: "calc(86 * var(--dvh, 1dvh))", overflowY: "auto",
    flexDirection: "column", gap: "10px", padding: "12px 16px", background: THEME.panel, border: `2px solid ${G.border}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "hunger";
  element.setAttribute("role", "alertdialog");
  element.setAttribute("aria-label", T.title);
  element.addEventListener("click", (e) => e.stopPropagation());
  element.addEventListener("keydown", (e) => { // Tab で選んだボタンは、Enter とスペースでそのまま押せる（遊びのキーとして受けない）
    if ((e.key === "Enter" || e.key === " ") && e.target instanceof HTMLButtonElement) e.stopPropagation();
  });
  /** @type {HungerGuide | null} */
  let shown = null;
  return {
    element,
    update(guide) {
      if (guide === shown) return;
      shown = guide;
      element.style.display = guide ? "flex" : "none";
      if (!guide) return;
      const title = document.createElement("div");
      title.textContent = T.title;
      Object.assign(title.style, { color: G.border, fontWeight: "bold", fontSize: "1.15em" });
      const lines = hungerGuideLines(guide).map((line, i) => {
        const el = document.createElement("div");
        setKeyText(el, line);
        Object.assign(el.style, { lineHeight: "1.55", overflowWrap: "anywhere", color: i === 2 && guide.food ? THEME.accent : THEME.text });
        return el;
      });
      // 音は、閉じられたかどうかで main.js が決める
      const row = document.createElement("div");
      Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "8px" });
      row.append(...(guide.food ? [createButton(T.open, () => onClose(true), { kind: "decide", sound: "none" }), createButton(T.later, () => onClose(false), { sound: "none" })] : [createButton(T.ok, () => onClose(false), { kind: "decide", sound: "none" })]));
      for (const b of row.querySelectorAll("button")) Object.assign(b.style, { flex: "1 1 auto", minHeight: `${G.buttonPx}px` });
      element.replaceChildren(title, ...lines, row);
    },
  };
}
