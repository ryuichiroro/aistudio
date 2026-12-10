// 描画のみ。state を読んで DOM に反映する。
import { speciesById } from "../data/monsters.js";
import {
  TILE_VIEW, UNKNOWN_VIEW, PLAYER_VIEW, THEME, TEXT, HP_DANGER_RATIO, LOG_LINES,
} from "../data/view.js";
import { playerStats } from "../core/stats.js";
import { visibleIndices } from "../core/vision.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {{ glyph: string, color: string }} CellView */

/**
 * root の中に画面を作り、state を描く関数を返す。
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
  const board = document.createElement("pre");
  board.style.lineHeight = "1.1";
  board.style.margin = "0.5em 0";
  const log = document.createElement("div");
  log.style.whiteSpace = "pre";
  log.style.minHeight = `${LOG_LINES * 1.3}em`;
  const help = document.createElement("div");
  help.style.color = THEME.muted;
  help.style.fontSize = "0.85em";
  help.style.marginTop = "0.5em";
  help.textContent = TEXT.help;
  const overlay = createOverlay();
  root.replaceChildren(status, board, log, help, overlay.element);

  return (state) => {
    const maxHp = playerStats(state.player.level).hp;
    status.textContent = TEXT.status({ ...state.player, floor: state.floor, maxHp, turn: state.turn });
    status.style.color = state.player.hp <= maxHp * HP_DANGER_RATIO ? THEME.danger : THEME.text;
    board.replaceChildren(...boardRows(state));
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

/**
 * 盤面を行ごとの要素にする。同じ色が続く文字は 1 つの span にまとめる。
 * @param {GameState} state
 * @returns {Node[]}
 */
function boardRows(state) {
  const { map, player, seen } = state;
  const visible = new Set(visibleIndices(map, player));
  /** @type {Map<number, CellView>} */
  const actors = new Map();
  for (const m of state.monsters) {
    const s = speciesById(m.species);
    actors.set(m.y * map.width + m.x, { glyph: s.glyph, color: m.shiny ? s.shinyColor : s.color });
  }
  actors.set(player.y * map.width + player.x, PLAYER_VIEW);

  /** @type {Node[]} */
  const nodes = [];
  for (let y = 0; y < map.height; y++) {
    /** @type {CellView | null} */
    let run = null;
    const flush = () => {
      if (!run) return;
      const span = document.createElement("span");
      span.style.color = run.color;
      span.textContent = run.glyph;
      nodes.push(span);
      run = null;
    };
    for (let x = 0; x < map.width; x++) {
      const view = cellView(state, y * map.width + x, visible.has(y * map.width + x), seen, actors);
      if (run && run.color === view.color) run.glyph += view.glyph;
      else { flush(); run = { glyph: view.glyph, color: view.color }; }
    }
    flush();
    nodes.push(document.createTextNode("\n"));
  }
  return nodes;
}

/**
 * 1 マスの表示。見えているマスはモンスターと明るい地形、見たことがあるだけなら暗い地形。
 * @param {GameState} state
 * @param {number} i
 * @param {boolean} isVisible
 * @param {readonly number[]} seen
 * @param {Map<number, CellView>} actors
 * @returns {CellView}
 */
function cellView(state, i, isVisible, seen, actors) {
  const tile = TILE_VIEW[state.map.tiles[i]];
  if (isVisible) return actors.get(i) ?? tile;
  if (seen[i] === 1) return { glyph: tile.glyph, color: tile.seenColor };
  return UNKNOWN_VIEW;
}
