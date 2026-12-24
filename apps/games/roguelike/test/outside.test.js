// 枠の外を押して閉じてよい画面の判定（GD 196 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { closesOutside } from "../src/input/outside.js";

const idle = { started: true, naming: null, levelUp: null, help: null, soundOpen: false, pause: null, dexOpen: false, mapOpen: false, aiming: null, skillAim: null, turning: false, foot: null };
/** @param {object} [state] @param {object} [view] @param {object} [open] */
const closes = (state = {}, view = {}, open = {}) => closesOutside(/** @type {any} */ ({ ...createGame(1), levelChoice: null, stairsPrompt: false, ...state }), /** @type {any} */ ({ ...idle, ...view }), { expeditions: false, registering: false, overlay: false, ...open });

test("枠の外: 閉じても元に戻るだけの画面は閉じる。何も開いていなければ何もしない", () => {
  assert.equal(closes(), false);
  for (const view of [{ dexOpen: true }, { soundOpen: true }, { pause: 0 }, { help: 0 }, { titleMenu: "hub" }, { naming: "rename" }, { foot: {} }]) assert.equal(closes({}, view), true, JSON.stringify(view));
  assert.equal(closes({}, {}, { overlay: true }), true);
  assert.equal(closes({ stairsPrompt: true }), true);
  for (const view of [{ dexOpen: true }, { soundOpen: true }, { help: 0 }]) assert.equal(closes({}, { ...view, started: false }), true, "タイトルでも");
  assert.equal(closes({}, { started: false }, { expeditions: true }), true);
});

test("枠の外: 断ったことになる画面は閉じない。上に重ねた画面だけなら閉じる", () => {
  for (const state of [{ offer: {} }, { bossOffer: {} }, { skillOffer: {} }, { levelChoice: {} }, { allyPick: {} }]) {
    assert.equal(closes(state), false, JSON.stringify(state));
    assert.equal(closes(state, { foot: {} }), false, JSON.stringify(state));
  }
  assert.equal(closes({ offer: {} }, {}, { overlay: true }), true, "申し出の上の比較は、申し出に戻るだけ");
  for (const state of [{ bossOffer: {} }, { skillOffer: {} }, { allyPick: {} }]) assert.equal(closes(state, {}, { overlay: true }), false, "閉じる操作が返事に使われる");
  assert.equal(closes({ levelChoice: {} }, { levelUp: {}, levelAllot: {} }), false, "能力の変化と選択は 1 枚なので、外を押しても閉じない");
});

test("枠の外: クリア後に連れて帰る仲間を選ぶ画面は閉じない", () => {
  assert.equal(closes({ status: "cleared" }, {}, { expeditions: true, registering: true }), false);
  assert.equal(closes({ status: "cleared" }, {}, { expeditions: true }), true, "記録などは今までどおり閉じる");
});

test("枠の外: 地図と向き選びは、外を押す操作を別に使う", () => {
  for (const view of [{ mapOpen: true }, { aiming: 0 }, { skillAim: 0 }, { turning: true }]) assert.equal(closes({}, view), false, JSON.stringify(view));
});
