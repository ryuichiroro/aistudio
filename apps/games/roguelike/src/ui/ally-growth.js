// レベルアップの札（GD 81 章）: 盤面の左に、上がった仲間と、選ぶもののない主人公（GD 35.1）ごとの能力の前と後・覚えたスキルをしばらく出す。押すとすべて消える。操作は止めない。消える時計は growth-clock.js（GD 240 章）。描画のみ。
import { belowBossBar } from "../data/board-view.js";
import { THEME } from "../data/view.js";
import { ALLY_GROWTH, PLAY_TEXT as T } from "../data/play-text.js";
import { createButton } from "./button.js";
import { createGrowthClock, guardPress } from "./growth-clock.js";
import { boardCovered, windowOpen } from "./open-windows.js";
import { levelCards } from "./play-text.js";
import { createStatChanges, createStatPair } from "./stat-changes.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./play-text.js").AllyLevelView} AllyLevelView */

/**
 * 札を作って盤面に置く。同じ仲間がまた上がったら新しい中身に替える。窓やメニューが開いている間は残り時間を止める。
 * @param {HTMLElement} root 窓を探す範囲
 * @param {HTMLElement} board 盤面の枠。札の外は、下のマスを押せるままにする
 * @returns {{ element: HTMLElement, update: (state: GameState, held: boolean, started: boolean) => void }} held は選ぶ画面などのために札を隠すか、started は冒険中か
 */
export function createAllyGrowth(root, board) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "4px", top: belowBossBar(ALLY_GROWTH.top), display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "4px", maxWidth: "calc(100% - 8px)", pointerEvents: "none", fontSize: ALLY_GROWTH.fontSize,
  });
  element.dataset.bar = "allyGrowth";
  const clock = createGrowthClock();
  /** @type {GameState | null} */
  let last = null;
  let hidden = false;
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer;
  let at = 0;
  /** 入らずに 1 列へ折り返した札は、1 つの表に作り直して列をそろえる @param {AllyLevelView} view */
  const alignStats = (view) => {
    const stats = element.querySelector(`[data-growth-for="${view.id}"] [data-stats]`);
    const [first, second] = /** @type {HTMLElement[]} */ ([...(stats?.children ?? [])]);
    if (second && second.offsetTop > first.offsetTop) stats?.replaceChildren(createStatChanges(view.stats));
  };
  const render = () => {
    const views = clock.views();
    element.replaceChildren(...views.map(card));
    views.forEach(alignStats);
    const cards = /** @type {HTMLElement[]} */ ([...element.children]);
    while (cards.length > 0 && element.offsetTop + element.offsetHeight > board.clientHeight) cards.pop()?.querySelector("[data-stats]")?.remove(); // 盤面に収まらない分は、下の札から見出しだけにする
    if (views.length === 0) { clearInterval(timer); timer = undefined; }
    else if (timer === undefined) { at = performance.now(); timer = setInterval(tick, ALLY_GROWTH.pollMs); }
  };
  const tick = () => {
    const now = performance.now();
    if (!hidden && !windowOpen(root) && clock.step(now - at)) render();
    at = now;
  };
  guardPress(window, board, (target) => target instanceof Node && element.contains(target) && !boardCovered(root), () => { clock.clear(); render(); });
  board.append(element);
  return {
    element,
    update(state, held, started) {
      if (state !== last || !started) {
        if (!started || (last && state.seed !== last.seed)) clock.clear(); // タイトルに戻った・新しい冒険
        else if (last) {
          if (state.turn > last.turn) clock.move();
          if (state.events !== last.events) levelCards(state).forEach(clock.show); // 途中セーブの再開と、称号だけが変わったときなどは出さない
          clock.keep((id) => id === "player" || state.allies.some((a) => a.id === id));
        }
      }
      if (state === last && held === hidden && started) return;
      last = state;
      hidden = held;
      element.style.display = held ? "none" : "flex";
      render();
    },
  };
}

/** @param {AllyLevelView} view @returns {HTMLElement} */
function card(view) {
  const el = document.createElement("div");
  el.dataset.growthFor = String(view.id);
  Object.assign(el.style, { position: "relative", pointerEvents: "auto", cursor: "pointer", padding: `4px ${ALLY_GROWTH.closeRoom}px 4px 8px`, background: THEME.panel, border: `1px solid ${THEME.success}`, borderRadius: `${THEME.radius}px`, opacity: "0.94", width: "max-content", maxWidth: "100%", boxSizing: "border-box" });
  el.dataset.choiceSound = "none";
  const close = createButton(T.growthCloseMark, undefined, { kind: "small", sound: "none" }); // 札のどこを押しても消えるので、押す処理は札が持つ
  close.setAttribute("aria-label", T.growthClose);
  close.tabIndex = -1; // しばらくで消えるので、キーで選ぶ順番には入れない
  Object.assign(close.style, { position: "absolute", right: "2px", top: "2px", minWidth: "0", width: `${ALLY_GROWTH.closeRoom - 4}px`, padding: "0", lineHeight: "1" });
  el.append(close, line(T.allyLevelTitle(view.name, view.from, view.to), THEME.accent));
  el.append(createStatPair(view.stats), ...(view.points ? [line(view.points, THEME.text)] : []), ...view.learned.map((name) => line(T.allyLearned(name), THEME.rare)));
  return el;
}

/** @param {string} text @param {string} color @returns {HTMLElement} */
function line(text, color) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = color;
  return el;
}
