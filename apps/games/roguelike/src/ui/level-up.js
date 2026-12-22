// 主人公のレベルアップの画面（GD 35.1）: 上がった能力と、能力ポイントの割り振り（GD 172 章。あとで振ってもよい）。閉じると身につけるものの選択（ui/level-choice.js）に進む。中身は ui/play-text.js が作る。描画のみ。
import { THEME } from "../data/view.js";
import { setKeyText } from "./key-text.js";
import { PLAY_TEXT as T } from "../data/play-text.js";
import { ALLOT_TEXT } from "../data/allot.js";
import { pointsLeft } from "../core/allot.js";
import { createAllotPanel } from "./allot-panel.js";
import { createStatChanges } from "./stat-changes.js";

/** @typedef {import("./play-text.js").LevelUpView} LevelUpView */

/**
 * 画面を作る。
 * @param {{ onClose: () => void, onUi: (cmd: import("./overlay.js").UiCommand) => void }} handlers
 * @returns {{ element: HTMLElement, update: (view: LevelUpView | null, state: import("../core/reduce.js").GameState) => void }} view が null なら出さない
 */
export function createLevelUpDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "2", boxSizing: "border-box",
    flexDirection: "column", gap: "8px", padding: "12px 16px", width: "max-content", maxWidth: "min(calc(92 * var(--vw, 1vw)), 420px)", maxHeight: "calc(86 * var(--dvh, 1dvh))", overflowY: "auto",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "levelUp";
  element.addEventListener("click", (e) => e.stopPropagation());
  const title = document.createElement("div");
  title.style.color = THEME.accent;
  const stats = document.createElement("div");
  const gained = document.createElement("div");
  const close = document.createElement("button");
  close.type = "button";
  close.dataset.choiceSound = "cancel";
  Object.assign(close.style, {
    font: "inherit", color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
    position: "sticky", bottom: "0", flex: "none", // 小さい画面で中身を送っても、閉じるボタンは見えたまま
    padding: "0 14px", minHeight: "44px", cursor: "pointer", touchAction: "manipulation",
  });
  close.addEventListener("click", handlers.onClose);
  const points = document.createElement("div");
  element.append(title, stats, gained, points, close);
  let shown = "";
  return {
    element,
    update(view, state) {
      element.style.display = view ? "flex" : "none";
      const key = view ? JSON.stringify([view, state.player.level, state.player.allot]) : "";
      if (key === shown) return;
      shown = key;
      if (!view) return;
      title.textContent = T.levelTitle(view.from, view.to);
      stats.replaceChildren(view.stats.length > 0 ? createStatChanges(view.stats) : T.noGain);
      gained.textContent = view.points;
      const left = pointsLeft(state.player) > 0;
      points.replaceChildren(...(left ? [createAllotPanel(state, view.plan ?? {}, handlers.onUi)] : []));
      setKeyText(close, left ? ALLOT_TEXT.later : T.ok);
    },
  };
}
