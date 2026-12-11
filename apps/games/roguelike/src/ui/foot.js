// 足元の画面（GD 26.2・26.3）: 拾う / 交換する / そのまま と、交換で手放すものの一覧。選択肢は input/foot.js が作る。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { footOptions, footTitle } from "../input/foot.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../input/foot.js").FootView} FootView */

/**
 * 画面を作る。view.foot が null でないときだけ出す。
 * @param {{ onChoose: (index: number) => void }} handlers index は選択肢の番目
 * @returns {{ element: HTMLElement, update: (state: GameState, foot: FootView | null) => void }}
 */
export function createFootDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "10px 14px", maxWidth: "92vw", maxHeight: "86vh", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "foot";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  Object.assign(title.style, { color: THEME.accent, whiteSpace: "pre-wrap" });
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", flexDirection: "column", gap: "6px" });
  element.append(title, buttons);

  let shown = "";
  return {
    element,
    update(state, foot) {
      const open = foot !== null && state.status === "playing";
      element.style.display = open ? "flex" : "none";
      if (!open) { shown = ""; return; }
      const options = footOptions(state, foot);
      const key = JSON.stringify([foot, options, state.turn]);
      if (key === shown) return;
      shown = key;
      title.textContent = footTitle(state, foot);
      buttons.replaceChildren(...options.map((o, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = TEXT.footOption(i, o.label);
        const current = i === foot.cursor;
        Object.assign(b.style, {
          font: "inherit", textAlign: "left", color: o.disabled ? THEME.muted : THEME.text, background: "transparent",
          border: `1px solid ${current ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "40px",
          cursor: o.disabled ? "not-allowed" : "pointer", touchAction: "manipulation",
        });
        b.addEventListener("click", () => { if (!o.disabled) handlers.onChoose(i); });
        return b;
      }));
    },
  };
}
