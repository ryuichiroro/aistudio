// ダンジョン選びのキー操作（GD 188・213 章）: 背後として選べなくしてある間に開いても、出たあとに 1 つ目を選び、移動キーと決定が効く。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import { DUNGEONS } from "../src/data/dungeons.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createExpeditionPanel } from "../src/ui/expeditions.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

const plainFocus = El.prototype.focus;
beforeEach(() => {
  installDom();
  // 本物と同じく、inert の中の部品にはフォーカスが置けない
  El.prototype.focus = function () {
    for (let el = /** @type {El | null} */ (this); el; el = el.parent) if (/** @type {any} */ (el).inert) return;
    plainFocus.call(this);
  };
});
afterEach(() => { El.prototype.focus = plainFocus; removeDom(); });

/** 「はじめから」を押して、ダンジョン選びが開いたところ */
function open() {
  const data = new Map();
  const store = createExpeditionStore({ getItem: (key) => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } });
  const state = fromAscii(["###", "#@#", "###"]);
  /** @type {(string | undefined)[]} */
  const started = [];
  const flow = createExpeditionFlow(/** @type {any} */ ({ store, state: () => state, redraw() {}, enabled: true, dungeons: () => DUNGEONS }));
  const panel = createExpeditionPanel(flow, /** @type {any} */ ({ attach() {} }), () => {}, () => {}, () => {});
  const root = /** @type {any} */ (panel.element);
  /** ui/render.js の draw と同じ順: 中身を作る → 手前の窓を選べるようにする → settle */
  const draw = () => {
    root.inert = true;
    panel.update(state, /** @type {any} */ ({ dex: {}, highScores: [], achieved: [], perksOff: [], titles: { owned: [], worn: null, missing: 0 } }));
    root.inert = false;
    panel.settle();
  };
  assert.ok(flow.beforeNew((prepare) => { started.push(prepare?.(state)?.dungeon); return true; }));
  draw();
  const picked = () => /** @type {any} */ (document.activeElement)?.dataset.dungeon;
  const key = (/** @type {string} */ code) => {
    let stopped = false;
    for (const run of root.handlers.keydown) run({ code, key: code, target: document.activeElement, preventDefault() {}, stopPropagation() { stopped = true; } });
    return stopped;
  };
  return { draw, picked, key, started };
}

test("ダンジョン選び: 開いたら先頭を選び、移動キーで動き、決定でそのダンジョンへ出発する", () => {
  const { picked, key, started } = open();
  assert.equal(picked(), DUNGEONS[0].id);
  for (const code of ["ArrowDown", "KeyD"]) assert.ok(key(code), code);
  assert.equal(picked(), DUNGEONS[2 % DUNGEONS.length].id);
  assert.ok(key("ArrowUp"));
  assert.equal(picked(), DUNGEONS[1].id);
  /** @type {any} */ (document.activeElement).click(); // 選んだボタンの Enter
  assert.deepEqual(started, [DUNGEONS[1].id]);
});

test("ダンジョン選び: 描き直しても、選んでいたダンジョンのまま", () => {
  const { draw, picked, key } = open();
  key("ArrowDown");
  draw();
  assert.equal(picked(), DUNGEONS[1].id);
});

test("窓の中を選ぶのは、手前の窓を選べるようにしたあと", () => {
  const draw = readFileSync(new URL("../src/ui/render.js", import.meta.url), "utf8").split("    draw(state, view) {")[1];
  for (const name of ["expeditions.settle();", "nameEntry.settle();", "screens.settle();"]) assert.ok(draw.indexOf(name) > draw.lastIndexOf("updateLayers(view);"), name);
});
