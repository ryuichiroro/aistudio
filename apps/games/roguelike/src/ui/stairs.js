// 階段の確認（GD 13 章）: 階段に乗った直後に「進む / とどまる」を盤面の上に出す。描画のみ。
import { THEME, TEXT } from "../data/view.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 階段の確認を作る。state.stairsPrompt のときだけ出す。
 * @param {{ onDescend: () => void, onStay: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
export function createStairsDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "10px 14px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "stairs";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  title.style.color = THEME.accent;
  title.textContent = TEXT.stairsTitle;
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", gap: "8px" });
  for (const [label, onClick] of /** @type {[string, () => void][]} */ ([[TEXT.stairsGo, handlers.onDescend], [TEXT.stairsStay, handlers.onStay]])) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    Object.assign(b.style, {
      font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
      borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", cursor: "pointer",
    });
    b.addEventListener("click", onClick);
    buttons.append(b);
  }
  element.append(title, buttons);
  return {
    element,
    update(state) {
      element.style.display = state.status === "playing" && state.stairsPrompt ? "flex" : "none";
    },
  };
}
