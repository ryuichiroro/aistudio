// 描画のみ。state を読んで DOM に反映する。入力は handlers に渡し、判断は main.js が行う。
import { THEME, TEXT, HP_DANGER_RATIO, LOG_LINES, SATIETY_DANGER, TOUCH } from "../data/view.js";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { createSwipe } from "@kit/input";
import { createTooltip } from "@kit/tooltip";
import { LEVEL } from "../data/rules.js";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { playerStats } from "../core/stats.js";
import { expForNext } from "../core/progress.js";
import { createBoard } from "./board.js";
import { createMonsterMenu } from "./menu.js";
import { drawAllyBar, createOfferDialog, drawAllyList } from "./allies.js";
import { createOverlay } from "./overlay.js";
import { createScreens } from "./screens.js";
import { createTouchControls } from "./controls.js";
import { createInventory } from "./inventory.js";
import { initLayout, applyLayout } from "./layout.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./screens.js").ScreenView & import("./overlay.js").OverlayView & { inventoryOpen: boolean, alliesOpen: boolean }} ViewState 画面だけの状態（state には入れない） */
/**
 * @typedef {object} Handlers
 * @property {(cell: import("@kit/grid").Point, left: number, top: number) => void} onBoardClick 盤面のマスと、root 内のクリック位置
 * @property {(id: number) => void} onAttack メニューで攻撃を選んだ
 * @property {(index: number) => void} onUse 持ち物をクリックした
 * @property {(cmd: import("./overlay.js").UiCommand) => void} onUi ステータス画面・比較画面の操作（上部の表示・仲間一覧のクリックで開く）
 * @property {(accept: boolean) => void} onAnswer 仲間の申し出に答えた
 * @property {(input: import("../data/keys.js").KeyAction) => void} onInput パッド・画面ボタン・盤面のスワイプ（キー入力と同じ扱い）
 * @property {() => void} onConfirm タイトル / 終了画面をタップした
 */

/**
 * root の中に画面を作る。表示領域いっぱいに広げ、横長なら盤面の右、縦長なら盤面の下に情報パネルを置く。
 * キャラの待機アニメと表示領域の変化には自分で描き直す。
 * 画面が狭いか指で操作する端末なら、パッドと画面ボタンを出してキーの説明を隠す。
 * @param {HTMLElement} root
 * @param {Handlers} handlers
 * @returns {{ draw: (state: GameState, view: ViewState) => void, menu: ReturnType<typeof createMonsterMenu> }}
 */
export function createRenderer(root, handlers) {
  const main = document.createElement("div");
  const status = document.createElement("div");
  status.style.cursor = "pointer";
  status.addEventListener("click", (e) => { e.stopPropagation(); handlers.onUi({ type: "openSheet", target: "player" }); });
  const allyBar = document.createElement("div");
  allyBar.style.minHeight = "1.35em";
  /** @param {number} id */
  const openAlly = (id) => handlers.onUi({ type: "openSheet", target: id });
  const board = createBoard(() => redrawBoard());
  board.element.style.touchAction = "none";
  main.append(status, allyBar, board.element);
  const log = document.createElement("div");
  Object.assign(log.style, { whiteSpace: "pre-wrap", minHeight: `${LOG_LINES * 1.35}em` });
  const tooltip = createTooltip();
  const inventory = createInventory(tooltip, handlers.onUse);
  const allyList = document.createElement("div");
  const help = document.createElement("div");
  Object.assign(help.style, { color: THEME.muted, fontSize: "0.85em", whiteSpace: "pre-wrap" });
  help.textContent = TEXT.help;
  const scroll = document.createElement("div");
  scroll.append(log, inventory.element, allyList, help);
  const menu = createMonsterMenu({ onAttack: handlers.onAttack });
  const offer = createOfferDialog({ onAnswer: handlers.onAnswer });
  const overlay = createOverlay(handlers.onUi);
  const controls = createTouchControls(handlers.onInput);
  const screens = createScreens({ onConfirm: handlers.onConfirm });
  const side = document.createElement("div");
  side.append(scroll, controls.element);
  root.replaceChildren(main, side, menu.element, offer.element, overlay.element, screens.element);
  const parts = { root, main, board: board.element, side, scroll, controls: controls.element };
  initLayout(parts);
  createSwipe(board.element, { threshold: SWIPE_THRESHOLD }).subscribe((dir) => {
    swipedAt = performance.now();
    handlers.onInput({ type: "move", dir });
  });
  const coarse = matchMedia("(pointer: coarse)");
  const layout = () => {
    applyLayout(parts);
    const touch = coarse.matches || document.documentElement.clientWidth < TOUCH.breakpoint;
    controls.element.style.display = touch ? "flex" : "none";
    help.style.display = touch ? "none" : "block";
  };
  layout();

  /** @type {GameState | null} */
  let last = null;
  /** スワイプの直後に来るクリックは無視する（スワイプを敵のクリックと取り違えない） */
  let swipedAt = -Infinity;
  board.element.addEventListener("click", (e) => {
    if (!last) return;
    e.stopPropagation();
    if (performance.now() - swipedAt < TOUCH.swipeClickGuardMs) return;
    const rect = root.getBoundingClientRect();
    handlers.onBoardClick(board.cellAt(e.clientX, e.clientY), e.clientX - rect.left, e.clientY - rect.top);
  });
  const redrawBoard = () => { if (last) board.draw(last, performance.now()); };
  setInterval(redrawBoard, IDLE_FRAME_MS);
  addEventListener("resize", layout);

  return {
    menu,
    draw(state, view) {
      last = state;
      const p = state.player;
      const maxHp = playerStats(p.level).hp;
      const nextExp = p.level < LEVEL.maxLevel ? expForNext(p.level) : null;
      status.textContent = TEXT.status({ ...p, floor: state.floor, maxHp, nextExp, turn: state.turn });
      const danger = p.hp <= maxHp * HP_DANGER_RATIO || p.satiety <= SATIETY_DANGER;
      status.style.color = danger ? THEME.danger : THEME.text;
      drawAllyBar(allyBar, state, openAlly);
      board.draw(state, performance.now());
      log.textContent = state.log.slice(-LOG_LINES).join("\n");
      inventory.update(state, view.inventoryOpen);
      drawAllyList(allyList, state, view.alliesOpen, openAlly);
      offer.update(state, view.compare !== null);
      overlay.update(state, view);
      screens.update(state, view);
    },
  };
}
