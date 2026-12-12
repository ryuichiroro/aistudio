// 操作の説明の画面（GD 17.1 の「ヘルプ（?）」）。描画のみ。
import { THEME, TEXT } from "../data/view.js";

/**
 * 説明の画面を作る。
 * @param {{ onClose: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (open: boolean, phone: boolean) => void }} phone ならキーの一覧を出さない（GD 37.1）
 */
export function createHelp(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "3",
    flexDirection: "column", gap: "10px", padding: "14px 16px", maxWidth: "min(94vw, 640px)", maxHeight: "86dvh", overflowY: "auto",
    boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "help";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  title.textContent = TEXT.helpTitle;
  title.style.color = THEME.accent;
  const body = document.createElement("div");
  Object.assign(body.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
  const keys = /** @type {HTMLElement} */ (body.cloneNode());
  body.textContent = TEXT.help;
  keys.textContent = TEXT.helpKeys;
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = TEXT.close;
  Object.assign(close.style, {
    alignSelf: "flex-end", font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "0 14px", minHeight: "44px", cursor: "pointer",
  });
  close.addEventListener("click", handlers.onClose);
  element.append(title, body, keys, close);
  return { element, update: (open, phone) => { element.style.display = open ? "flex" : "none"; keys.style.display = phone ? "none" : "block"; } };
}
