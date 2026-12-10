// 描画のみ。state を読んで DOM に反映する。
import { THEME, TEXT, HP_DANGER_RATIO, LOG_LINES } from "../data/view.js";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { playerStats } from "../core/stats.js";
import { createBoard } from "./board.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * root の中に画面を作り、state を描く関数を返す。キャラの待機アニメと画面幅の変化には自分で描き直す。
 * @param {HTMLElement} root
 * @returns {(state: GameState) => void}
 */
export function createRenderer(root) {
  document.body.style.background = THEME.background;
  root.style.color = THEME.text;
  root.style.fontFamily = "ui-monospace, Consolas, 'Courier New', monospace";
  root.style.position = "relative";
  root.style.display = "inline-block";

  const status = document.createElement("div");
  const board = createBoard();
  const log = document.createElement("div");
  log.style.whiteSpace = "pre";
  log.style.minHeight = `${LOG_LINES * 1.3}em`;
  const help = document.createElement("div");
  help.style.color = THEME.muted;
  help.style.fontSize = "0.85em";
  help.style.marginTop = "0.5em";
  help.textContent = TEXT.help;
  const overlay = createOverlay();
  root.replaceChildren(status, board.element, log, help, overlay.element);

  /** @type {GameState | null} */
  let last = null;
  const redrawBoard = () => { if (last) board.draw(last, performance.now()); };
  setInterval(redrawBoard, IDLE_FRAME_MS);
  addEventListener("resize", redrawBoard);

  return (state) => {
    last = state;
    const maxHp = playerStats(state.player.level).hp;
    status.textContent = TEXT.status({ ...state.player, floor: state.floor, maxHp, turn: state.turn });
    status.style.color = state.player.hp <= maxHp * HP_DANGER_RATIO ? THEME.danger : THEME.text;
    board.draw(state, performance.now());
    log.textContent = state.log.slice(-LOG_LINES).join("\n");
    overlay.update(state);
  };
}

/**
 * ゲームオーバー画面（盤面の上に重ねる）。
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
function createOverlay() {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", inset: "0", background: THEME.overlay, display: "none",
    flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.4em",
  });
  const title = document.createElement("div");
  title.style.fontSize = "1.8em";
  title.style.color = THEME.danger;
  title.textContent = TEXT.gameOverTitle;
  const stats = document.createElement("div");
  stats.style.textAlign = "center";
  stats.style.whiteSpace = "pre";
  const hint = document.createElement("div");
  hint.style.color = THEME.muted;
  hint.style.marginTop = "0.8em";
  hint.textContent = TEXT.gameOverHint;
  element.append(title, stats, hint);
  return {
    element,
    update(state) {
      const dead = state.status === "dead";
      element.style.display = dead ? "flex" : "none";
      element.dataset.gameover = String(dead);
      if (dead) stats.textContent = TEXT.gameOverStats({ ...state, level: state.player.level }).join("\n");
    },
  };
}
