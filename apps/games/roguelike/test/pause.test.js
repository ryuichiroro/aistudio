// 冒険中のメニュー（GD 198 章）の操作。
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAUSE_ITEMS } from "../src/data/pause.js";
import { createPause } from "../src/input/pause.js";

function setup() {
  /** @type {string[]} */
  const done = [];
  const view = { pause: /** @type {number | null} */ (null) };
  const act = (/** @type {string} */ id) => () => { done.push(id); };
  const pause = createPause({ view, redraw: () => {}, select: () => {}, actions: { settings: act("settings"), help: act("help"), records: act("records"), leave: act("leave") } });
  return { done, view, pause };
}

test("メニュー: 上下で選び、端でつながる。Esc か「冒険に戻る」で閉じる", () => {
  const { view, pause } = setup();
  pause.open();
  assert.equal(view.pause, 0);
  pause.input({ type: "move", dir: "n" });
  assert.equal(view.pause, PAUSE_ITEMS.length - 1);
  pause.input({ type: "move", dir: "s" });
  assert.equal(view.pause, 0);
  pause.input({ type: "move", dir: "e" });
  pause.input({ type: "attack" });
  assert.equal(view.pause, 0, "ほかの入力では変わらない");
  pause.input({ type: "confirm" });
  assert.equal(view.pause, null);
  pause.open();
  pause.input({ type: "close" });
  assert.equal(view.pause, null);
});

test("メニュー: 項目ごとの動きを呼び、重ねた画面を閉じたら同じ項目に戻れる", () => {
  const { done, view, pause } = setup();
  pause.open();
  PAUSE_ITEMS.forEach(({ id }, i) => {
    if (id === "resume") return;
    pause.choose(i);
    assert.equal(done.at(-1), id);
    assert.equal(view.pause, i);
  });
  pause.choose(99);
  assert.equal(done.length, PAUSE_ITEMS.length - 1);
});
