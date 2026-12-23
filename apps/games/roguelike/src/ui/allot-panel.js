// 能力ポイントを振る欄（GD 172 章）: ステータス画面の中に出す。＋ − で仮に振り、「反映する」で決める。描画のみ。
import { createButton } from "./button.js";
import { ALLOT_COLUMNS, ALLOT_TEXT as T } from "../data/allot.js";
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
 * @param {string} [noteSize] 説明の文字の大きさ
 * @param {boolean} [titled] 見出しを付けるか（窓の見出しに出す所では付けない）
 * @returns {HTMLElement}
 */
export function createAllotPanel(state, plan, onUi, noteSize = "0.86em", titled = true) {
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
  title.style.fontWeight = "bold";
  note.style.fontSize = noteSize;
  const grid = document.createElement("div");
  Object.assign(grid.style, { display: "grid", gridTemplateColumns: ALLOT_COLUMNS, columnGap: "4px", margin: "2px 0", width: "max-content", maxWidth: "100%" });
  for (const k of STAT_KEYS) {
    const minus = step(T.minus, (plan[k] ?? 0) > 0, () => set(addAllot(plan, { [k]: -1 })));
    const plus = step(T.plus, canAllot(planned, k), () => set(addAllot(plan, { [k]: 1 })));
    minus.ariaLabel = T.step(k, false);
    plus.ariaLabel = T.step(k, true);
    minus.style.marginLeft = "var(--space-md)";
    const cells = statRow({ label: CARD_TEXT.statLabels[k], before: now[k], after: next[k] }).slice(0, 4); // 増えた分は、振った数の列で分かる
    cells.forEach((c, i) => { c.style.color = (plan[k] ?? 0) > 0 ? THEME.success : i === 0 ? THEME.muted : THEME.strong; });
    cells[2].style.textAlign = "center";
    const used = text(T.used(planned.allot[k] ?? 0), THEME.muted);
    used.style.textAlign = "center";
    const row = document.createElement("div"); // 行の間に線を引けるよう、1 行を 1 つの要素にする
    row.dataset.stat = k;
    Object.assign(row.style, { display: "grid", gridColumn: "1 / -1", gridTemplateColumns: "subgrid", alignItems: "center", padding: "2px 0 1px", borderTop: k === STAT_KEYS[0] ? "" : `1px solid ${THEME.border}` });
    row.append(...cells, minus, used, plus);
    grid.append(row);
  }
  const auto = autoPlan(planned);
  const ready = canApply(player, plan);
  const actions = document.createElement("div");
  Object.assign(actions.style, { display: "flex", flexWrap: "wrap", gap: "6px" });
  actions.append(
    createButton(T.apply, () => onUi({ type: "allotApply" }), { kind: "decide", disabled: !ready, sound: "confirm" }),
    step(T.auto, Object.keys(auto).length > 0, () => set(addAllot(plan, auto))),
  );
  el.append(...(titled ? [title] : []), note, grid, actions);
  return el;
}

/**
 * スマホのステータスで、振る前に出す 1 行（GD 246 章）: 残りの数と、振る欄を開くボタン。
 * @param {number} left @param {(cmd: import("./overlay.js").UiCommand) => void} onUi @returns {HTMLElement}
 */
export function createAllotRow(left, onUi) {
  const el = document.createElement("div");
  el.dataset.allot = "row";
  const title = text(T.title(left), THEME.accent);
  title.style.fontWeight = "bold";
  Object.assign(el.style, { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" });
  el.append(title, createButton(T.spend, () => onUi({ type: "allotPlan", plan: {} }), { current: true, sound: "confirm" }));
  return el;
}

/** @param {string} content @param {string} color @returns {HTMLElement} */
function text(content, color) {
  const el = document.createElement("div");
  el.textContent = content;
  el.style.color = color;
  return el;
}

/** 仮に振るボタン @param {string} label @param {boolean} enabled @param {() => void} onClick @returns {HTMLButtonElement} */
const step = (label, enabled, onClick) => createButton(label, onClick, { disabled: !enabled, sound: "cursor" });
