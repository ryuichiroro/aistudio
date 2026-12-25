// 作戦の切り替え（GD 26.6）: カードのボタン、「全員」、R キー、P のあと番号キー。作戦は 2 つだけ。古い途中セーブの読み替え。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { KEY_BINDINGS } from "../src/data/keys.js";
import { ALLY_TACTICS, SAVE } from "../src/data/rules.js";
import { TACTIC_NAMES } from "../src/data/tactic-text.js";
import { createCommands } from "../src/input/commands.js";
import { createAllyOrder } from "../src/input/order-pick.js";
import { createInputRouter } from "../src/input/router.js";
import { createAllyPanel } from "../src/ui/ally-panel.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/data/rules.js").Tactic} Tactic */
beforeEach(installDom);
afterEach(removeDom);

/** 本物の入力と仲間欄をつなぐ @param {boolean} phone @param {Tactic[]} tactics */
function setup(phone, tactics) {
  let state = fromAscii(["#######", "#@MUK.#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  state.allies.forEach((a, i) => { a.tactic = tactics[i]; });
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, foot: null, aiming: null, skillAim: null, equipPick: null, givePick: null, compare: null, sheet: null, phone,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e", menu: false,
  });
  const closed = { isOpen: () => false, close() {} };
  const order = createAllyOrder({ state: () => state, view, achieved: () => [], windowOpen: () => false, commit() {}, redraw() {}, select() {} });
  const shared = {
    state: () => state, view, redraw: () => panel.update(state, view, phone), closeMenus() {}, select() {},
    dispatch: (/** @type {any} */ a) => { state = reduce(state, a); panel.update(state, view, phone); },
  };
  const route = createInputRouter(/** @type {any} */ ({
    ...shared, setState() {}, save() {}, achieved: () => [], order, clicks: { stop: () => false }, expeditions: closed,
    screen: { menu: closed, popup: closed, holding: () => false }, pause: { open() {} }, closeCheer: () => false, closeSign: () => false,
    commands: createCommands(/** @type {any} */ (shared)),
  }));
  const panel = createAllyPanel(/** @type {any} */ ({ onInput: route, achieved: () => [], order }), () => {}, /** @type {any} */ ({ attach() {} }));
  shared.redraw();
  const root = /** @type {El} */ (/** @type {unknown} */ (panel.element));
  const names = Object.values(TACTIC_NAMES).map((t) => t.short);
  return {
    state: () => state, tactics: () => state.allies.map((a) => a.tactic),
    key: (/** @type {string} */ code) => route(/** @type {any} */ (KEY_BINDINGS)[code]),
    all: () => /** @type {El} */ (root.querySelectorAll().find((e) => e.textContent.startsWith("全員"))).click(),
    card: (/** @type {number} */ i) => {
      const card = /** @type {El} */ (root.all().find((e) => e.dataset.allyId === String(state.allies[i].id)));
      /** @type {El} */ (card.querySelectorAll().find((e) => names.includes(e.textContent))).click();
    },
  };
}

test("作戦は「いっしょに戦う」「ついてきて」の 2 つだけで、標準は「いっしょに戦う」", () => {
  assert.deepEqual([...ALLY_TACTICS.tactics], ["together", "follow"]);
  assert.deepEqual(Object.keys(TACTIC_NAMES), ["together", "follow"]);
  const s = fromAscii(["####", "#@M#", "####"]);
  assert.equal(reduce(s, /** @type {any} */ ({ type: "tactic", id: null, tactic: "free" })), s, "なくなった作戦は選べない");
});

for (const phone of [false, true]) {
  const where = phone ? "スマホ" : "PC";
  test(`${where}: カード・「全員」・R・P のあと番号のどれでも、2 つを行き来するだけでターンは進まない`, () => {
    const g = setup(phone, ["together", "together", "together"]);
    for (const next of ["follow", "together", "follow"]) {
      g.card(1);
      assert.deepEqual(g.tactics(), ["together", next, "together"]);
    }
    g.card(1);
    for (const next of ["follow", "together", "follow", "together"]) { g.all(); assert.deepEqual(g.tactics(), [next, next, next]); }
    for (const next of ["follow", "together", "follow", "together"]) { g.key("KeyR"); assert.deepEqual(g.tactics(), [next, next, next]); }
    g.key("KeyP");
    for (const next of ["follow", "together", "follow"]) { g.key("Digit3"); assert.deepEqual(g.tactics(), ["together", "together", next]); }
    const before = g.state();
    for (const code of ["Digit4", "Digit5"]) g.key(code);
    assert.equal(g.state(), before, "仲間のいない番号は何も起きない");
    assert.equal(before.turn, 0);
  });

  test(`${where}: 「全員」と R は、作戦がばらばらでも全員を同じ作戦にそろえる`, () => {
    for (let n = 0; n < 8; n++) {
      const mixed = [0, 1, 2].map((i) => ALLY_TACTICS.tactics[(n >> i) & 1]);
      for (const press of /** @type {const} */ (["all", "KeyR"])) {
        const g = setup(phone, mixed);
        if (press === "all") g.all(); else g.key(press);
        assert.equal(new Set(g.tactics()).size, 1, mixed.join());
      }
    }
  });
}

test("古い途中セーブの「自由に戦う」だけが「いっしょに戦う」になる。ほかの仲間・倒れた仲間・やり直しの地点・残りのデータはそのまま", () => {
  /** @param {string} mark 直す仲間の作戦 */
  const saved = (mark) => {
    const s = /** @type {any} */ (fromAscii(["#######", "#@MUK.#", "#######"]));
    s.allies[0].tactic = "follow";
    s.allies[1].tactic = mark;
    s.fallen = { ...structuredClone(s.allies[2]), id: 90, tactic: mark };
    s.lost = [{ ...structuredClone(s.allies[2]), id: 91, tactic: "follow" }, structuredClone(s.fallen)];
    s.checkpoint = structuredClone(s);
    return JSON.parse(JSON.stringify(s));
  };
  const old = saved("free");
  const read = migrateSavedGame(old, 21);
  assert.deepEqual(read, saved("together"));
  assert.deepEqual(old, saved("free"), "元のデータは書き換えない");
  assert.ok(isSavedGame(read));
  assert.equal(SAVE.version, 22);
  assert.deepEqual(migrateSavedGame(saved("follow"), 21), saved("follow"));
});
