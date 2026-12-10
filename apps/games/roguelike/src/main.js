// roguelike の起動。シードを決め、入力を reduce に、状態を描画につなぐ。
import { createKeyboard } from "@kit/input";
import { createGame, reduce } from "./core/reduce.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { createRenderer } from "./ui/render.js";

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
const render = createRenderer(root);
let state = createGame(chooseSeed());
render(state);

createKeyboard(KEY_BINDINGS).subscribe((input) => {
  const action = input.type === "restart" ? { type: "restart", seed: randomSeed() } : input;
  const next = reduce(state, /** @type {import("./core/reduce.js").Action} */ (action));
  if (next === state) return;
  state = next;
  render(state);
});
root.dataset.ready = "true";
