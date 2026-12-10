// 描画のみ。state を読んで DOM に反映する。入力は handlers に渡し、判断は main.js が行う。
import { THEME, TEXT, HP_DANGER_RATIO, LOG_LINES, SATIETY_DANGER, SLOT_LABELS, TOUCH } from "../data/view.js";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { createSwipe } from "@kit/input";
import { INVENTORY_MAX, LEVEL } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { playerStats } from "../core/stats.js";
import { expForNext } from "../core/progress.js";
import { createBoard } from "./board.js";
import { createMonsterMenu } from "./menu.js";
import { allyBarText, createOfferDialog, drawAllyList } from "./allies.js";
import { createScreens } from "./screens.js";
import { createTouchControls } from "./controls.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./screens.js").ScreenView & { inventoryOpen: boolean, alliesOpen: boolean, selectedAlly: number | null }} ViewState 画面だけの状態（state には入れない） */
/**
 * @typedef {object} Handlers
 * @property {(cell: import("@kit/grid").Point, left: number, top: number) => void} onBoardClick 盤面のマスと、root 内のクリック位置
 * @property {(id: number) => void} onAttack メニューで攻撃を選んだ
 * @property {(index: number) => void} onUse 持ち物をクリックした
 * @property {(id: number) => void} onSelectAlly 仲間一覧の行をクリックした
 * @property {(accept: boolean) => void} onAnswer 仲間の申し出に答えた
 * @property {(input: import("../data/keys.js").KeyAction) => void} onInput パッド・画面ボタン・盤面のスワイプ（キー入力と同じ扱い）
 * @property {() => void} onConfirm タイトル / 終了画面をタップした
 */

/**
 * root の中に画面を作る。キャラの待機アニメと画面幅の変化には自分で描き直す。
 * 画面が狭いか指で操作する端末なら、パッドと画面ボタンを出してキーの説明を隠す。
 * @param {HTMLElement} root
 * @param {Handlers} handlers
 * @returns {{ draw: (state: GameState, view: ViewState) => void, menu: ReturnType<typeof createMonsterMenu> }}
 */
export function createRenderer(root, handlers) {
  document.body.style.background = THEME.background;
  root.style.color = THEME.text;
  root.style.fontFamily = "ui-monospace, Consolas, 'Courier New', monospace";
  root.style.position = "relative";
  root.style.display = "inline-block";
  root.style.maxWidth = "100%";
  document.body.style.margin = "8px";

  const status = document.createElement("div");
  const allyBar = document.createElement("div");
  allyBar.style.minHeight = "1.3em";
  const board = createBoard(() => root.getBoundingClientRect().height - board.element.getBoundingClientRect().height);
  board.element.style.touchAction = "none";
  const log = document.createElement("div");
  log.style.whiteSpace = "pre";
  log.style.minHeight = `${LOG_LINES * 1.3}em`;
  const inventory = document.createElement("div");
  inventory.style.marginTop = "0.4em";
  const allyList = document.createElement("div");
  allyList.style.marginTop = "0.4em";
  const help = document.createElement("div");
  Object.assign(help.style, { color: THEME.muted, fontSize: "0.85em", marginTop: "0.5em", whiteSpace: "pre-wrap" });
  help.textContent = TEXT.help;
  const menu = createMonsterMenu({ onAttack: handlers.onAttack });
  const offer = createOfferDialog({ onAnswer: handlers.onAnswer });
  const controls = createTouchControls(handlers.onInput);
  const screens = createScreens({ onConfirm: handlers.onConfirm });
  root.replaceChildren(status, allyBar, board.element, log, controls.element, inventory, allyList, help, menu.element, offer.element, screens.element);
  createSwipe(board.element, { threshold: SWIPE_THRESHOLD }).subscribe((dir) => {
    swipedAt = performance.now();
    handlers.onInput({ type: "move", dir });
  });
  const coarse = matchMedia("(pointer: coarse)");
  const layout = () => {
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
  addEventListener("resize", () => { layout(); redrawBoard(); });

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
      allyBar.textContent = allyBarText(state);
      board.draw(state, performance.now());
      log.textContent = state.log.slice(-LOG_LINES).join("\n");
      drawInventory(inventory, state, view.inventoryOpen, handlers.onUse);
      drawAllyList(allyList, state, { open: view.alliesOpen, selectedId: view.selectedAlly }, handlers.onSelectAlly);
      offer.update(state);
      screens.update(state, view);
    },
  };
}

/**
 * 持ち物: 見出しは常に、一覧は開いているときだけ。一覧の行をクリックすると使う。
 * @param {HTMLElement} el
 * @param {GameState} state
 * @param {boolean} open
 * @param {(index: number) => void} onUse
 */
function drawInventory(el, state, open, onUse) {
  const title = document.createElement("div");
  title.style.color = THEME.muted;
  title.textContent = TEXT.inventoryTitle(state.inventory.length, INVENTORY_MAX);
  if (!open) { el.replaceChildren(title); return; }
  const rows = state.inventory.map((kind, i) => {
    const row = document.createElement("div");
    row.textContent = TEXT.inventoryItem(SLOT_LABELS[i], itemById(kind).name);
    row.style.cursor = "pointer";
    row.addEventListener("click", (e) => { e.stopPropagation(); onUse(i); });
    return row;
  });
  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.textContent = TEXT.inventoryEmpty;
    rows.push(empty);
  }
  el.replaceChildren(title, ...rows);
}

