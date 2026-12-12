// 主人公のレベルアップの画面（GD 35.1）: 上がった能力と新しく覚えたスキル。中身は ui/play-text.js が作る。描画のみ。
import { THEME } from "../data/view.js";
import { setKeyText } from "./key-text.js";
import { PLAY_TEXT as T } from "../data/play-text.js";

/** @typedef {import("./play-text.js").LevelUpView} LevelUpView */

/**
 * 画面を作る。
 * @param {{ onClose: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (view: LevelUpView | null) => void }} view が null なら出さない
 */
export function createLevelUpDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "2", boxSizing: "border-box",
    flexDirection: "column", gap: "8px", padding: "12px 16px", width: "max-content", maxWidth: "min(92vw, 420px)", maxHeight: "86dvh", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "levelUp";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  title.style.color = THEME.accent;
  const stats = document.createElement("div");
  stats.style.whiteSpace = "pre-wrap";
  const skills = document.createElement("div");
  Object.assign(skills.style, { whiteSpace: "pre-wrap", fontSize: "0.92em", color: THEME.success });
  const close = document.createElement("button");
  close.type = "button";
  setKeyText(close, T.ok);
  Object.assign(close.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
    padding: "0 14px", minHeight: "44px", cursor: "pointer", touchAction: "manipulation",
  });
  close.addEventListener("click", handlers.onClose);
  element.append(title, stats, skills, close);
  return {
    element,
    update(view) {
      element.style.display = view ? "flex" : "none";
      if (!view) return;
      title.textContent = T.levelTitle(view.from, view.to);
      stats.textContent = view.rows.length > 0 ? view.rows.join("\n") : T.noGain;
      skills.textContent = view.learned.map((s) => T.learned(s.name, s.desc)).join("\n");
      skills.style.display = view.learned.length > 0 ? "block" : "none";
    },
  };
}
