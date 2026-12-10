// 描画のみ。state を読んで DOM に反映する。
import { TILE_VIEW, PLAYER_VIEW, THEME, TEXT } from "../data/view.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * root の中に画面を作り、state を描く関数を返す。
 * @param {HTMLElement} root
 * @returns {(state: GameState) => void}
 */
export function createRenderer(root) {
  document.body.style.background = THEME.background;
  root.style.color = THEME.text;
  root.style.fontFamily = "ui-monospace, Consolas, 'Courier New', monospace";

  const status = document.createElement("div");
  const board = document.createElement("pre");
  board.style.lineHeight = "1.1";
  board.style.margin = "0.5em 0";
  const help = document.createElement("div");
  help.style.color = THEME.muted;
  help.style.fontSize = "0.85em";
  help.textContent = TEXT.help;
  root.replaceChildren(status, board, help);

  return (state) => {
    status.textContent = TEXT.status(state);
    board.replaceChildren(...boardRows(state));
  };
}

/**
 * 盤面を行ごとの要素にする。同じ色が続く文字は 1 つの span にまとめる。
 * @param {GameState} state
 * @returns {Node[]}
 */
function boardRows(state) {
  const { map, player } = state;
  /** @type {Node[]} */
  const nodes = [];
  for (let y = 0; y < map.height; y++) {
    /** @type {{ text: string, color: string } | null} */
    let run = null;
    const flush = () => {
      if (!run) return;
      const span = document.createElement("span");
      span.style.color = run.color;
      span.textContent = run.text;
      nodes.push(span);
      run = null;
    };
    for (let x = 0; x < map.width; x++) {
      const view = x === player.x && y === player.y ? PLAYER_VIEW : TILE_VIEW[map.tiles[y * map.width + x]];
      if (run && run.color === view.color) run.text += view.glyph;
      else { flush(); run = { text: view.glyph, color: view.color }; }
    }
    flush();
    nodes.push(document.createTextNode("\n"));
  }
  return nodes;
}
