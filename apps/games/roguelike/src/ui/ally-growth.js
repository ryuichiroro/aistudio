// 仲間のレベルアップの札（GD 81 章）: 盤面の左に、上がった仲間ごとの能力の前と後・覚えたスキルをしばらく出す。操作は止めない。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { THEME } from "../data/view.js";
import { ALLY_GROWTH, PLAY_TEXT as T } from "../data/play-text.js";
import { allyLevelViews } from "./play-text.js";
import { createStatChanges } from "./stat-changes.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./play-text.js").AllyLevelView} AllyLevelView */

/**
 * 札を作る。同じ仲間がまた上がったら新しい中身に替える。held の間（主人公のレベルアップの画面など）は消さず、閉じてから数え直す。
 * @returns {{ element: HTMLElement, update: (state: GameState, held: boolean) => void }}
 */
export function createAllyGrowth() {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "4px", top: belowBossBar(ALLY_GROWTH.top), display: "flex", flexDirection: "column", gap: "4px", maxWidth: "calc(100% - 8px)", pointerEvents: "none", fontSize: "0.82em",
  });
  element.dataset.bar = "allyGrowth";
  /** @type {Map<number, { view: AllyLevelView, until: number }>} */
  const shown = new Map();
  /** @type {GameState | null} */
  let last = null;
  let lastHeld = false;
  let timer = 0;
  /** 入らずに 1 列へ折り返した札は、1 つの表に作り直して列をそろえる @param {AllyLevelView} view */
  const alignStats = (view) => {
    const stats = element.querySelector(`[data-growth-for="${view.id}"] [data-stats]`);
    const [first, second] = /** @type {HTMLElement[]} */ ([...(stats?.children ?? [])]);
    if (second && second.offsetTop > first.offsetTop) stats?.replaceChildren(createStatChanges(view.stats));
  };
  const clean = () => {
    const now = performance.now();
    for (const [id, s] of shown) if (!lastHeld && s.until <= now) shown.delete(id);
    element.replaceChildren(...[...shown.values()].map((s) => card(s.view)));
    for (const { view } of shown.values()) alignStats(view);
    const cards = /** @type {HTMLElement[]} */ ([...element.children]);
    while (cards.length > 0 && element.offsetTop + element.offsetHeight > (element.parentElement?.clientHeight ?? Infinity)) cards.pop()?.querySelector("[data-stats]")?.remove(); // 盤面に収まらない分は、下の札から見出しだけにする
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
  el.dataset.growthFor = String(view.id);
  Object.assign(el.style, { padding: "4px 8px", background: THEME.panel, border: `1px solid ${THEME.success}`, borderRadius: `${THEME.radius}px`, opacity: "0.94", width: "max-content", maxWidth: "100%", boxSizing: "border-box" });
  el.append(line(T.allyLevelTitle(view.name, view.from, view.to), THEME.accent));
  const stats = document.createElement("div"); // 表を 2 つ横に並べ、入らない幅では下へ折り返す
  stats.dataset.stats = "";
  Object.assign(stats.style, { display: "flex", flexWrap: "wrap", alignItems: "flex-start", columnGap: "12px", rowGap: "2px" });
  const half = Math.ceil(view.stats.length / 2);
  stats.append(createStatChanges(view.stats.slice(0, half)), createStatChanges(view.stats.slice(half)));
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
