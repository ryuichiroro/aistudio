// 遊び方の画面（GD 49 章）: めくり方と、章の中身。
import { test } from "node:test";
import assert from "node:assert/strict";
import { guideStep, isGuideSeen } from "../src/input/guide.js";
import { CONTROLS_HELP, GUIDE_PAGES, KEYS_HELP } from "../src/data/guide.js";
import { TOOLBAR } from "../src/data/keys.js";

const last = GUIDE_PAGES.length - 1;

test("左右でめくり、端で止まる。Enter は次へ進み、最後の章で閉じる。Esc と H はいつでも閉じる", () => {
  assert.equal(guideStep(0, { type: "move", dir: "e" }), 1);
  assert.equal(guideStep(1, { type: "move", dir: "w" }), 0);
  assert.equal(guideStep(0, { type: "move", dir: "w" }), 0);
  assert.equal(guideStep(last, { type: "move", dir: "e" }), last);
  assert.equal(guideStep(2, { type: "move", dir: "n" }), 2);
  assert.equal(guideStep(0, { type: "confirm" }), 1);
  assert.equal(guideStep(last, { type: "confirm" }), null);
  for (const type of /** @type {const} */ (["close", "help"])) assert.equal(guideStep(1, { type }), null);
  assert.equal(guideStep(0, { type: "slot", index: 3 }), 3);
  assert.equal(guideStep(0, { type: "slot", index: 8 }), 0, "ない章には移らない");
  assert.equal(guideStep(1, { type: "wait" }), 1);
});

test("章は題と説明を持ち、最後は操作の一覧。見返すためのボタンが常に出ている", () => {
  for (const p of GUIDE_PAGES.slice(0, -1)) assert.ok(p.title && p.items.length >= 3 && p.items.every(([a, b]) => a && b), p.title);
  assert.equal(GUIDE_PAGES[last].items.length, 0);
  assert.ok(CONTROLS_HELP.length > 5 && KEYS_HELP.length > 3);
  assert.ok(TOOLBAR.some((b) => b.input.type === "help" && b.label === "遊び方"));
});

test("見たかの保存値の形", () => {
  assert.ok(isGuideSeen({ seen: true }));
  for (const bad of [null, {}, { seen: 1 }, "seen"]) assert.ok(!isGuideSeen(bad));
});
