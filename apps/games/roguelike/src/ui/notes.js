// 盤面に重ねる短い案内（GD 214 章）: 左上に今の目的、下にヒント（動けない・止まった理由があれば、そちらを先に）と最新のログ。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { OBJECTIVE_LABEL, OBJECTIVE_TEXT, OBJECTIVE_VIEW } from "../data/first-steps.js";
import { TIP_RULES } from "../data/tips.js";
import { THEME } from "../data/view.js";
import { objectiveOf } from "../core/objective.js";
import { setKeyText } from "./key-text.js";

/**
 * 案内を盤面の枠に置く。どれもクリックを通すので、下のマスはそのまま押せる。
 * @param {HTMLElement} board 盤面の枠
 * @param {HTMLElement} latest 最新のログ（ui/panel.js）
 * @returns {{ update: (state: import("../core/reduce.js").GameState, view: { tip: string | null, notice?: string | null }) => void }}
 */
export function createNotes(board, latest) {
  const objective = document.createElement("div");
  objective.dataset.bar = "objective";
  objective.setAttribute("role", "status");
  Object.assign(objective.style, {
    position: "absolute", left: "4px", top: belowBossBar(OBJECTIVE_VIEW.top), maxWidth: OBJECTIVE_VIEW.maxWidth, height: `${OBJECTIVE_VIEW.height}px`, lineHeight: `${OBJECTIVE_VIEW.height}px`,
    boxSizing: "border-box", padding: "0 8px", background: THEME.overlay, color: THEME.text, borderLeft: `3px solid ${THEME.accent}`, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", pointerEvents: "none",
  });
  const label = document.createElement("span");
  label.textContent = OBJECTIVE_LABEL;
  Object.assign(label.style, { color: THEME.accent, fontWeight: "bold", marginRight: "8px" });
  const goal = document.createElement("span");
  objective.append(label, goal);
  const tip = document.createElement("div");
  tip.dataset.bar = "tip";
  tip.setAttribute("role", "status");
  Object.assign(tip.style, { padding: "4px 8px", background: THEME.panel, color: THEME.accent, borderLeft: `3px solid ${THEME.accent}` });
  const notes = document.createElement("div");
  Object.assign(notes.style, { position: "absolute", left: "0", right: "0", bottom: "0", pointerEvents: "none" });
  notes.append(tip, latest);
  board.append(objective, notes);
  return {
    update(state, view) {
      const id = objectiveOf(state);
      const text = id ? OBJECTIVE_TEXT[id] : "";
      objective.hidden = !id;
      if (goal.textContent !== text) goal.textContent = text; // 変わったときだけ読み上げる
      const line = view.notice ?? (view.tip ? `${TIP_RULES.label}　${view.tip}` : null);
      tip.hidden = !line;
      if (line) setKeyText(tip, line);
    },
  };
}
