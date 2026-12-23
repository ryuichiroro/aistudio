// 盤面に重ねる短い案内（GD 214 章）: 左上に今の目的、下にヒント（動けない・止まった理由があれば、そちらを先に）と最新のログ。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { OBJECTIVE_LABEL, OBJECTIVE_TEXT, OBJECTIVE_VIEW } from "../data/first-steps.js";
import { TIP_RULES } from "../data/tips.js";
import { THEME } from "../data/view.js";
import { objectiveOf } from "../core/objective.js";
import { setKeyText } from "./key-text.js";
import { currentUiScale } from "./ui-scale.js";

/**
 * 盤面の下に積んだ案内が、真ん中の主人公と周り 8 マスに届かないか。届くなら、ヒントだけを目的の欄の下へ移す（GD 246 章）。
 * @param {number} board 盤面の高さ @param {number} stack 積んだ案内の高さ @param {number} cell 1 マス（どれも同じ単位） @returns {boolean}
 */
export const clearOfHero = (board, stack, cell) => board - stack >= board / 2 + cell * 1.5;

/**
 * 案内を盤面の枠に置く。どれもクリックを通すので、下のマスはそのまま押せる。
 * @param {{ element: HTMLElement, cellRect: (cell: import("@kit/grid").Point) => { height: number } }} view 盤面
 * @param {HTMLElement} latest 最新のログ（ui/panel.js）
 * @returns {{ update: (state: import("../core/reduce.js").GameState, view: { tip: string | null, notice?: string | null }) => void, place: () => void }} place は盤面の大きさが変わったときに置き直す
 */
export function createNotes(view, latest) {
  const board = view.element;
  const objective = document.createElement("div");
  objective.dataset.bar = "objective";
  objective.setAttribute("role", "status");
  Object.assign(objective.style, {
    position: "absolute", left: "4px", top: belowBossBar(OBJECTIVE_VIEW.top), maxWidth: `var(--objective-width, ${OBJECTIVE_VIEW.maxWidth})`, height: `${OBJECTIVE_VIEW.height}px`, lineHeight: `${OBJECTIVE_VIEW.height}px`,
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
  const place = () => {
    if (tip.hidden) return;
    Object.assign(tip.style, { position: "", top: "", left: "", maxWidth: "", fontSize: "" });
    if (clearOfHero(board.clientHeight, notes.offsetHeight, view.cellRect({ x: 0, y: 0 }).height / currentUiScale())) return;
    // 盤面の下に積む .notes の中に置いたまま、盤面の上端から測る
    Object.assign(tip.style, { position: "absolute", left: "4px", maxWidth: OBJECTIVE_VIEW.phoneEffects, fontSize: "var(--text-xs)" });
    tip.style.top = `${OBJECTIVE_VIEW.effectsTop - notes.offsetTop}px`;
  };
  return {
    place,
    update(state, { tip: hint, notice }) {
      const id = objectiveOf(state);
      const text = id ? OBJECTIVE_TEXT[id] : "";
      objective.hidden = !id;
      if (goal.textContent !== text) goal.textContent = text; // 変わったときだけ読み上げる
      const line = notice ?? (hint ? `${TIP_RULES.label}　${hint}` : null);
      tip.hidden = !line;
      if (line) setKeyText(tip, line);
      place();
    },
  };
}
