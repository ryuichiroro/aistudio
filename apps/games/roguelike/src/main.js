// roguelike の起動。シードを決め、入力を reduce に、状態を描画につなぐ。画面だけの状態（持ち物の開閉・メニュー）もここで持つ。
import { createKeyboard } from "@kit/input";
import { createGame, reduce } from "./core/reduce.js";
import { visibleMonsterAt } from "./core/command.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { createRenderer } from "./ui/render.js";

/** @typedef {import("./core/reduce.js").Action} Action */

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

const root = getRoot();
let state = createGame(chooseSeed());
const view = { inventoryOpen: false };

const screen = createRenderer(root, {
  onBoardClick(cell, left, top) {
    const m = state.status === "playing" ? visibleMonsterAt(state, cell) : null;
    if (m) screen.menu.open(state, m, left, top);
    else screen.menu.close();
  },
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onUse(index) {
    dispatch({ type: "use", index });
  },
});

/**
 * action を reduce に渡し、変わったら描き直す。
 * @param {Action} action
 */
function dispatch(action) {
  const next = reduce(state, action);
  if (next === state) return;
  state = next;
  if (state.status !== "playing") { view.inventoryOpen = false; screen.menu.close(); }
  screen.draw(state, view);
}

createKeyboard(KEY_BINDINGS).subscribe((input) => {
  switch (input.type) {
    case "inventory":
      view.inventoryOpen = !view.inventoryOpen;
      screen.draw(state, view);
      return;
    case "slot":
      if (view.inventoryOpen) dispatch({ type: "use", index: input.index });
      return;
    case "close":
      screen.menu.close();
      view.inventoryOpen = false;
      screen.draw(state, view);
      return;
    case "confirm":
      dispatch(state.status === "playing" ? { type: "descend" } : { type: "restart", seed: randomSeed() });
      return;
    default:
      screen.menu.close();
      dispatch(input);
  }
});
document.addEventListener("click", () => screen.menu.close());
screen.draw(state, view);
root.dataset.ready = "true";
