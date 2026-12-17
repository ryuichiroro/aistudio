// 仲間のレベルアップの札（GD 81 章）: 盤面の左に、上がった仲間ごとの能力の前と後・覚えたスキルをしばらく出す。操作は止めない。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { THEME } from "../data/view.js";
import { ALLY_GROWTH, PLAY_TEXT as T } from "../data/play-text.js";
import { DIFF_MARKS } from "../data/monster-card.js";
import { allyLevelViews } from "./play-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./play-text.js").AllyLevelView} AllyLevelView */

/**
 * 札を作る。同じ仲間がまた上がったら新しい中身に替える。held の間（主人公のレベルアップの画面など）は消さず、閉じてから数え直す。
 * @returns {{ element: HTMLElement, update: (state: GameState, held: boolean) => void }}
 */
export function createAllyGrowth() {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "4px", top: belowBossBar(ALLY_GROWTH.top), display: "flex", flexDirection: "column", gap: "4px", maxWidth: "70%", pointerEvents: "none", fontSize: "0.82em",
  });
  element.dataset.bar = "allyGrowth";
  /** @type {Map<number, { view: AllyLevelView, until: number }>} */
  const shown = new Map();
  /** @type {GameState | null} */
  let last = null;
  let lastHeld = false;
  let timer = 0;
  const clean = () => {
    const now = performance.now();
    for (const [id, s] of shown) if (!lastHeld && s.until <= now) shown.delete(id);
    element.replaceChildren(...[...shown.values()].map((s) => card(s.view)));
    clearTimeout(timer);
    if (shown.size > 0 && !lastHeld) timer = window.setTimeout(clean, Math.max(0, Math.min(...[...shown.values()].map((s) => s.until)) - now) + 50);
  };
  return {
    element,
    update(state, held) {
      if (state === last && held === lastHeld) return;
      const until = performance.now() + ALLY_GROWTH.ms;
      if (last && state.seed !== last.seed) shown.clear(); // 新しい冒険
      if (last && state !== last) for (const view of allyLevelViews(state)) { shown.delete(view.id); shown.set(view.id, { view, until }); } // 途中セーブの再開では出さない
      for (const id of shown.keys()) if (!state.allies.some((a) => a.id === id)) shown.delete(id);
      if (held || lastHeld) for (const s of shown.values()) s.until = until;
      last = state;
      lastHeld = held;
      element.style.display = held ? "none" : "flex";
      clean();
    },
  };
}

/** @param {AllyLevelView} view @returns {HTMLElement} */
function card(view) {
  const el = document.createElement("div");
  Object.assign(el.style, { padding: "4px 8px", background: THEME.panel, border: `1px solid ${THEME.success}`, borderRadius: `${THEME.radius}px`, opacity: "0.94", width: "max-content", maxWidth: "100%", boxSizing: "border-box" });
  el.append(line(T.allyLevelTitle(view.name, view.from, view.to), THEME.accent));
  const stats = document.createElement("div");
  Object.assign(stats.style, { display: "grid", gridTemplateColumns: "max-content max-content", columnGap: "12px" });
  for (const s of view.stats) {
    const up = s.after > s.before;
    stats.append(line(up ? `${T.compareStat(s.label, s.before, s.after)} ${DIFF_MARKS.up.text}${s.after - s.before}` : `${s.label} ${s.after}`, up ? DIFF_MARKS.up.color : THEME.muted));
  }
  el.append(stats, ...view.learned.map((name) => line(T.allyLearned(name), THEME.rare)));
  return el;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function line(text, color) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = color;
  return el;
}
