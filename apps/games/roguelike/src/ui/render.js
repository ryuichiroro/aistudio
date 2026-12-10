// 描画のみ。state を読んで DOM に反映する。入力は handlers に渡し、判断は main.js が行う。
import { THEME, TEXT, HP_DANGER_RATIO, LOG_LINES, SATIETY_DANGER, TOUCH, BANNER } from "../data/view.js";
import { FX_COLORS } from "../data/fx.js";
import { createFx } from "./fx.js";
import { createStairsDialog } from "./stairs.js";
import { createLearnDialog } from "./learn.js";
import { createAimHint } from "./aim.js";
import { createMapViews } from "./map-view.js";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { createSwipe } from "@kit/input";
import { createTooltip } from "@kit/tooltip";
import { LEVEL } from "../data/rules.js";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { playerPower } from "../core/effective.js";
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
/**
 * 画面だけの状態（state には入れない）。fxSpeed は次の演出の早送りの倍率（押しっぱなしなら 1 より大きい）
 * aiming は投げる向きを選んでいる持ち物の位置（選んでいなければ null）
 * @typedef {import("./screens.js").ScreenView & import("./overlay.js").OverlayView & { inventoryOpen: boolean, alliesOpen: boolean, fxSpeed: number, aiming: number | null, mapOpen: boolean, soundOpen: boolean }} ViewState
 */
/**
 * @typedef {object} Handlers
 * @property {(cell: import("@kit/grid").Point, left: number, top: number) => void} onBoardClick 盤面のマスと、root 内のクリック位置
 * @property {(id: number) => void} onAttack メニューで攻撃を選んだ
 * @property {(index: number) => void} onUse 持ち物をクリックした
 * @property {(cmd: import("./overlay.js").UiCommand) => void} onUi ステータス画面・比較画面の操作（上部の表示・仲間一覧のクリックで開く）
 * @property {(accept: boolean) => void} onAnswer 仲間の申し出に答えた
 * @property {() => void} onDescend 階段の確認で進む
 * @property {(forget: number | null) => void} onLearn スキルを忘れる選択（null は覚えない）
 * @property {() => void} onStay 階段の確認でとどまる
 * @property {() => void} onCancelAim 投げる向きの選択をやめる
 * @property {() => void} onCloseMap 全体マップをタップした
 * @property {() => void} onNewGame タイトルで「はじめから」を選んだ（保存した続きを捨てる）
 * @property {(input: import("../data/keys.js").KeyAction) => void} onInput パッド・画面ボタン・盤面のスワイプ（キー入力と同じ扱い）
 * @property {() => void} onConfirm タイトル / 終了画面をタップした
 */

/**
 * root の中に画面を作る。表示領域いっぱいに広げ、横長なら盤面の右、縦長なら盤面の下に情報パネルを置く。
 * キャラの待機アニメ・演出・ボス部屋の炎と表示領域の変化には自分で描き直す（演出は state.events から作る）。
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
  const stairs = createStairsDialog({ onDescend: handlers.onDescend, onStay: handlers.onStay });
  const learn = createLearnDialog({ onLearn: handlers.onLearn });
  const aim = createAimHint({ onCancel: handlers.onCancelAim });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const fx = createFx({ reduced: () => motion.matches });
  const banner = document.createElement("div");
  Object.assign(banner.style, {
    position: "absolute", left: "0", right: "0", top: "38%", textAlign: "center", pointerEvents: "none", display: "none",
    color: FX_COLORS.banner, fontWeight: "bold", textShadow: `0 0 6px ${THEME.background}, 0 0 2px ${THEME.background}`,
  });
  board.element.append(banner);
  const maps = createMapViews(board.element, { onClose: handlers.onCloseMap });
  const controls = createTouchControls(handlers.onInput);
  const screens = createScreens({ onConfirm: handlers.onConfirm, onNewGame: handlers.onNewGame });
  const side = document.createElement("div");
  side.append(scroll, controls.element);
  root.replaceChildren(main, side, menu.element, offer.element, stairs.element, learn.element, aim.element, overlay.element, screens.element);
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
  /** @type {ViewState | null} */
  let lastView = null;
  let lastIdleFrame = -1;
  let wasHolding = false;
  /** 盤面と名前の表示を now の演出つきで描く */
  const redrawBoard = () => {
    if (!last) return;
    const now = performance.now();
    const frame = fx.frame(now);
    board.draw(last, now, frame);
    banner.style.display = frame.banner ? "block" : "none";
    if (frame.banner) {
      banner.textContent = frame.banner.text;
      banner.style.fontSize = `${Math.round(board.element.clientWidth * BANNER.widthRatio)}px`;
      banner.style.opacity = String(frame.banner.t < BANNER.fadeFrom ? 1 : (1 - frame.banner.t) / (1 - BANNER.fadeFrom));
    }
  };
  /** 毎フレーム: 演出中・ボス部屋のある階は描き直し、それ以外は待機アニメのコマが変わったときだけ。終了画面の待ちが明けたら出す */
  const tick = () => {
    const now = performance.now();
    const idleFrame = Math.floor(now / IDLE_FRAME_MS);
    if (last && (fx.busy(now) || last.bossRoom || idleFrame !== lastIdleFrame)) redrawBoard();
    lastIdleFrame = idleFrame;
    const holding = fx.holding(now);
    if (wasHolding && !holding && last && lastView) screens.update(last, lastView, false);
    wasHolding = holding;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  addEventListener("resize", layout);

  return {
    menu,
    draw(state, view) {
      const now = performance.now();
      if (last && state !== last) {
        if (state.seed !== last.seed || state.turn < last.turn) fx.clear(); // 新しい冒険
        else fx.play(state, now, view.fxSpeed);
      }
      last = state;
      lastView = view;
      const p = state.player;
      const maxHp = playerPower(state).hp;
      const nextExp = p.level < LEVEL.maxLevel ? expForNext(p.level) : null;
      status.textContent = TEXT.status({ ...p, floor: state.floor, maxHp, nextExp, turn: state.turn });
      const danger = p.hp <= maxHp * HP_DANGER_RATIO || p.satiety <= SATIETY_DANGER;
      status.style.color = danger ? THEME.danger : THEME.text;
      drawAllyBar(allyBar, state, openAlly);
      redrawBoard();
      log.textContent = state.log.slice(-LOG_LINES).join("\n");
      inventory.update(state, view.inventoryOpen);
      drawAllyList(allyList, state, view.alliesOpen, openAlly);
      offer.update(state, view.compare !== null);
      overlay.update(state, view);
      stairs.update(state);
      learn.update(state);
      aim.update(state, view.aiming);
      maps.update(state, view.mapOpen);
      screens.update(state, view, fx.holding(now));
    },
  };
}
