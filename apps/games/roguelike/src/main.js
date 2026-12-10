// roguelike の起動。シードを決め、入力（キー・タッチ）を reduce に、状態を描画につなぐ。
// 画面だけの状態（タイトル、持ち物・仲間一覧の開閉、メニュー、ハイスコア）もここで持つ。
import { createKeyboard } from "@kit/input";
import { createStore } from "@kit/storage";
import { createGame, reduce } from "./core/reduce.js";
import { visibleMonsterAt } from "./core/command.js";
import { addHighScore, isHighScoreList, scoreEntry } from "./core/highscores.js";
import { HIGH_SCORES } from "./data/rules.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { MENU_WIDTH } from "./data/view.js";
import { createRenderer } from "./ui/render.js";

/** @typedef {import("./core/reduce.js").Action} Action */
/** @typedef {import("./data/keys.js").KeyAction} KeyAction */
/** @typedef {import("./core/highscores.js").ScoreEntry} ScoreEntry */

/**
 * アプリのルート要素を取得する。
 * @returns {HTMLElement}
 */
function getRoot() {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app not found");
  return root;
}

/**
 * URL の ?seed= があればそれを、なければランダムなシードを使う。
 * @returns {number}
 */
function chooseSeed() {
  const fromUrl = Number.parseInt(new URLSearchParams(location.search).get("seed") ?? "", 10);
  return Number.isFinite(fromUrl) ? fromUrl >>> 0 : randomSeed();
}

/** @returns {number} */
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

const scores = createStore({
  key: HIGH_SCORES.key, version: HIGH_SCORES.version, defaults: /** @type {ScoreEntry[]} */ ([]), validate: isHighScoreList,
});
const root = getRoot();
let state = createGame(chooseSeed());
/** @type {import("./ui/render.js").ViewState} */
const view = {
  started: false, highScores: scores.load(), lastRank: -1, inventoryOpen: false, alliesOpen: false, selectedAlly: null,
};

const screen = createRenderer(root, {
  onBoardClick(cell, left, top) {
    const m = view.started && state.status === "playing" ? visibleMonsterAt(state, cell) : null;
    if (m) screen.menu.open(state, m, Math.min(left, root.clientWidth - MENU_WIDTH), top);
    else screen.menu.close();
  },
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onUse(index) {
    dispatch({ type: "use", index });
  },
  onSelectAlly(id) {
    view.selectedAlly = view.selectedAlly === id ? null : id;
    redraw();
  },
  onAnswer(accept) {
    dispatch({ type: "recruit", accept });
  },
  onInput: handleInput,
  onConfirm: () => handleInput({ type: "confirm" }),
});

function redraw() {
  screen.draw(state, view);
}

/**
 * action を reduce に渡し、変わったら描き直す。冒険が終わったらハイスコアに記録する。
 * @param {Action} action
 */
function dispatch(action) {
  if (!view.started) return;
  const next = reduce(state, action);
  if (next === state) return;
  const ended = state.status === "playing" && next.status !== "playing";
  state = next;
  if (ended) {
    const result = addHighScore(scores.load(), scoreEntry(state));
    scores.save(result.list);
    view.highScores = result.list;
    view.lastRank = result.rank;
    view.inventoryOpen = view.alliesOpen = false;
    screen.menu.close();
  }
  redraw();
}

/**
 * キー・パッド・画面ボタン・スワイプの入力。
 * @param {KeyAction} input
 */
function handleInput(input) {
  if (input.type === "confirm" && (!view.started || state.status !== "playing")) {
    if (view.started) { state = createGame(randomSeed()); view.started = false; } // 終了画面 → タイトル
    else { view.started = true; view.lastRank = -1; } // タイトル → 冒険
    redraw();
    return;
  }
  if (!view.started) return;
  switch (input.type) {
    case "inventory":
      view.inventoryOpen = !view.inventoryOpen;
      redraw();
      return;
    case "allies":
      view.alliesOpen = !view.alliesOpen;
      redraw();
      return;
    case "slot":
      if (view.inventoryOpen) dispatch({ type: "use", index: input.index });
      return;
    case "close":
      if (state.offer) { dispatch({ type: "recruit", accept: false }); return; }
      screen.menu.close();
      view.inventoryOpen = view.alliesOpen = false;
      redraw();
      return;
    case "confirm":
      dispatch(state.offer ? { type: "recruit", accept: true } : { type: "descend" });
      return;
    default:
      screen.menu.close();
      dispatch(input);
  }
}

createKeyboard(KEY_BINDINGS).subscribe(handleInput);
document.addEventListener("click", () => screen.menu.close());
redraw();
root.dataset.ready = "true";
