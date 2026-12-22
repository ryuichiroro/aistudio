// 能力ポイントを振る欄（GD 172 章）: ステータス画面の中に出す。＋ − で仮に振り、「反映する」で決める。描画のみ。
import { ALLOT_TEXT as T } from "../data/allot.js";
import { STAT_KEYS } from "../data/rules.js";
import { THEME } from "../data/view.js";
import { addAllot, autoPlan, canAllot, canApply, pointsLeft } from "../core/allot.js";
import { playerPower } from "../core/effective.js";
import { CARD_TEXT } from "../data/monster-card.js";
import { statRow } from "./stat-changes.js";

/**
 * 欄を作る（Lv 1 なら何も出さない）。
 * @param {import("../core/reduce.js").GameState} state
 * @param {import("../core/allot.js").Allot} plan まだ反映していない、仮の割り振り
 * @param {(cmd: import("./overlay.js").UiCommand) => void} onUi
 * @returns {HTMLElement}
 */
export function createAllotPanel(state, plan, onUi) {
  const el = document.createElement("div");
  el.dataset.allot = "";
  const player = state.player;
  if (player.level <= 1) return el;
  const planned = { ...player, allot: addAllot(player.allot, plan) };
  const [now, next] = [playerPower(state), playerPower({ ...state, player: planned })];
  const left = pointsLeft(planned);
  const set = (/** @type {import("../core/allot.js").Allot} */ p) => onUi({ type: "allotPlan", plan: p });
  const title = text(T.title(left), left > 0 ? THEME.accent : THEME.muted);
  const note = text(T.note, THEME.muted);
  note.style.fontSize = "0.85em";
  const grid = document.createElement("div");
  Object.assign(grid.style, { display: "grid", gridTemplateColumns: "repeat(4, max-content) minmax(max-content, 1fr) max-content max-content", alignItems: "center", gap: "4px", margin: "4px 0", maxWidth: "340px" });
  for (const k of STAT_KEYS) {
    const minus = button(T.minus, (plan[k] ?? 0) > 0, () => set(addAllot(plan, { [k]: -1 })));
    const plus = button(T.plus, canAllot(planned, k), () => set(addAllot(plan, { [k]: 1 })));
    minus.ariaLabel = T.step(k, false);
    plus.ariaLabel = T.step(k, true);
    minus.style.justifySelf = "end";
    const cells = statRow({ label: CARD_TEXT.statLabels[k], before: now[k], after: next[k] }).slice(0, 4); // 増えた分は、振った数の列で分かる
    for (const c of cells) c.style.color = (plan[k] ?? 0) > 0 ? THEME.success : THEME.text;
    grid.append(...cells, minus, text(T.used(planned.allot[k] ?? 0), THEME.muted), plus);
  }
  const auto = autoPlan(planned);
  const ready = canApply(player, plan);
  const actions = document.createElement("div");
  Object.assign(actions.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
  actions.append(
    button(T.apply, ready, () => onUi({ type: "allotApply" }), "confirm"),
    button(T.auto, Object.keys(auto).length > 0, () => set(addAllot(plan, auto))),
  );
  el.append(title, note, grid, actions);
  return el;
}

/** @param {string} content @param {string} color @returns {HTMLElement} */
function text(content, color) {
  const el = document.createElement("div");
  el.textContent = content;
  el.style.color = color;
  return el;
}

/** @param {string} label @param {boolean} enabled @param {() => void} onClick @param {"cursor" | "confirm"} [sound] @returns {HTMLButtonElement} */
function button(label, enabled, onClick, sound = "cursor") {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (!enabled) b.setAttribute("aria-disabled", "true");
  b.dataset.choiceSound = sound;
  Object.assign(b.style, {
    font: "inherit", color: enabled ? THEME.text : THEME.muted, background: "transparent", border: `1px solid ${enabled ? THEME.accent : THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "4px 12px", minWidth: "44px", minHeight: "40px", cursor: enabled ? "pointer" : "default", touchAction: "manipulation",
  });
  b.addEventListener("click", () => { if (enabled) onClick(); });
  return b;
}
