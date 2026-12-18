// 能力ポイントを振る欄（GD 172 章）: ステータス画面の中に出す。描画のみ。
import { ALLOT, ALLOT_TEXT as T } from "../data/allot.js";
import { STAT_KEYS } from "../data/rules.js";
import { THEME } from "../data/view.js";
import { canAllot, pointsLeft } from "../core/allot.js";

/**
 * 欄を作る。残りがなければ、振った数だけを見せる（Lv 1 なら何も出さない）。
 * @param {import("../core/reduce.js").Player} player
 * @param {(stat: import("../data/monsters.js").StatKey | "auto") => void} onAllot
 * @returns {HTMLElement}
 */
export function createAllotPanel(player, onAllot) {
  const el = document.createElement("div");
  el.dataset.allot = "";
  if (player.level <= 1) return el;
  const left = pointsLeft(player);
  const title = document.createElement("div");
  title.textContent = T.title(left);
  title.style.color = left > 0 ? THEME.accent : THEME.muted;
  const note = document.createElement("div");
  note.textContent = T.note;
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.85em" });
  const grid = document.createElement("div");
  Object.assign(grid.style, { display: "flex", flexWrap: "wrap", gap: "6px", margin: "4px 0" });
  grid.append(...STAT_KEYS.map((k) => button(T.row(k, player.allot?.[k] ?? 0), canAllot(player, k), () => onAllot(k))));
  if (/** @type {import("../data/monsters.js").StatKey[]} */ (Object.keys(ALLOT.auto)).some((k) => canAllot(player, k))) grid.append(button(T.auto, true, () => onAllot("auto")));
  el.append(title, note, grid);
  return el;
}

/** @param {string} label @param {boolean} enabled @param {() => void} onClick @returns {HTMLButtonElement} */
function button(label, enabled, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.disabled = !enabled;
  Object.assign(b.style, {
    font: "inherit", color: enabled ? THEME.text : THEME.muted, background: "transparent", border: `1px solid ${enabled ? THEME.accent : THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "4px 10px", minHeight: "40px", cursor: enabled ? "pointer" : "default", touchAction: "manipulation",
  });
  b.addEventListener("click", onClick);
  return b;
}
