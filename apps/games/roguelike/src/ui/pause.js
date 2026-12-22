// 冒険中に Esc で開くメニュー（GD 198 章）。描画のみ。操作は input/pause.js。
import { Z } from "../data/design.js";
import { PAUSE_ITEMS, PAUSE_TEXT } from "../data/pause.js";
import { THEME } from "../data/view.js";
import { setKeyText } from "./key-text.js";

/**
 * 画面を暗くして、中央に項目を縦に並べる。上に設定などを重ねている間は隠す。
 * @param {{ onChoose: (index: number) => void }} handlers
 * @returns {{ element: HTMLElement, update: (view: Pick<import("./render.js").ViewState, "pause" | "soundOpen" | "dexOpen" | "help" | "naming">) => void }}
 */
export function createPauseMenu(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "fixed", inset: "0", display: "none", alignItems: "center", justifyContent: "center", background: THEME.overlay, zIndex: Z.confirm });
  element.dataset.backdrop = ""; // 枠の外を押すと閉じる（input/outside.js）
  element.addEventListener("click", (e) => e.stopPropagation());
  const dialog = document.createElement("section");
  dialog.dataset.dialog = "pause";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-label", PAUSE_TEXT.title);
  Object.assign(dialog.style, {
    display: "flex", flexDirection: "column", gap: "10px", boxSizing: "border-box", width: "min(calc(88 * var(--vw, 1vw)), 320px)", maxHeight: "calc(92 * var(--dvh, 1dvh))", overflowY: "auto", padding: "18px",
    background: THEME.panel, border: `2px solid ${THEME.accent}`, borderRadius: `${THEME.buttonRadius}px`,
  });
  const title = document.createElement("div");
  title.textContent = PAUSE_TEXT.title;
  Object.assign(title.style, { color: THEME.accent, fontSize: "1.5em", fontWeight: "bold", textAlign: "center" });
  const buttons = PAUSE_ITEMS.map((item, i) => {
    const b = document.createElement("button");
    b.type = "button";
    setKeyText(b, item.label);
    Object.assign(b.style, {
      font: "inherit", fontSize: "1.1em", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
      flex: "none", minHeight: "48px", padding: "0 12px", cursor: "pointer", touchAction: "manipulation",
    });
    b.addEventListener("click", () => handlers.onChoose(i));
    return b;
  });
  const hint = document.createElement("div");
  setKeyText(hint, PAUSE_TEXT.hint);
  Object.assign(hint.style, { color: THEME.muted, fontSize: "0.85em", textAlign: "center" });
  dialog.append(title, ...buttons, hint);
  element.append(dialog);
  return {
    element,
    update(view) {
      element.style.display = view.pause !== null && !view.soundOpen && !view.dexOpen && view.help === null && !view.naming ? "flex" : "none";
      buttons.forEach((b, i) => {
        const current = i === view.pause;
        b.style.borderColor = current ? THEME.accent : THEME.border;
        b.style.color = current ? THEME.accent : THEME.text;
      });
    },
  };
}
