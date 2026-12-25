// 達成バナーを閉じる操作（GD 197 章）: Esc の順番、残りの数、隠れている間、クラスの解放と、冒険の結果に響かないこと。
import assert from "node:assert/strict";
import { test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { lockClasses } from "../src/core/class-lock.js";
import { ACHIEVEMENT_CHEER } from "../src/data/achievement-look.js";
import { createInputRouter } from "../src/input/router.js";
import { cheerFirst, createCheerControl } from "../src/ui/achievement-queue.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/data/keys.js").KeyAction} KeyAction */

const FIELD = ["##########", "#@..m....#", "#........#", "#........#", "##########"];

/** main.js と同じつなぎ方で、入力とバナーだけを動かす @param {GameState} first */
function setup(first = fromAscii(FIELD, { rooms: [{ x: 1, y: 1, w: 8, h: 3 }] })) {
  let state = first;
  const seen = /** @type {string[]} */ ([]), done = { rest: 0, paused: 0, back: 0, over: 0, worn: /** @type {string[]} */ ([]) };
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, levelUp: null, foot: null, aiming: null, skillAim: null, equipPick: null, sheet: null,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e", hidden: false, overlay: false,
  });
  const refresh = () => { view.cheerFirst = cheerFirst(state, cheer.pending()); };
  const cheer = createCheerControl({
    blocked: () => view.hidden || view.mapOpen || view.overlay, ended: () => state.status !== "playing", wornMs: ACHIEVEMENT_CHEER.wornMs,
    show: (id) => { if (id) seen.push(id); }, rest: (n) => { done.rest = n; }, wear: (id) => { done.worn.push(id); return true; }, onDone: () => { done.over++; refresh(); },
  });
  const closed = { isOpen: () => false, close() {} };
  const route = createInputRouter(/** @type {any} */ ({
    state: () => state, view, select() {}, redraw: refresh, closeMenus() {}, clicks: { stop: () => false }, order: { active: () => false }, expeditions: closed,
    screen: { menu: closed, popup: closed, holding: () => false }, pause: { open: () => { done.paused++; } },
    commands: { overlayOpen: () => view.overlay, handleUi: () => { done.back++; view.overlay = false; }, learnInput: (/** @type {any} */ i) => { state = reduce(state, { type: "allyPick", index: i.index }); refresh(); } },
    dispatch: (/** @type {any} */ a) => { state = reduce(state, a); refresh(); }, closeCheer: cheer.close, closeSign: () => false,
  }));
  const earn = (/** @type {string[]} */ ...ids) => { cheer.add(ids); refresh(); cheer.step(100); };
  return { cheer, view, seen, done, earn, input: (/** @type {any} */ i) => route(/** @type {KeyAction} */ (i)), state: () => state };
}

test("移動や攻撃をしても、時間がたっても消えない。Esc で 1 つずつ閉じ、残りの数が合う。最後まで閉じてから Esc でメニュー", () => {
  const g = setup();
  g.earn("a", "b", "c");
  assert.deepEqual([g.seen, g.done.rest], [["a"], 2]);
  for (const i of [{ type: "move", dir: "e" }, { type: "attack" }, { type: "wait" }, { type: "confirm" }]) { g.input(i); g.cheer.step(60000); }
  assert.deepEqual([g.seen, g.done.rest], [["a"], 2]);
  const turn = g.state().turn;
  g.input({ type: "close" });
  assert.deepEqual([g.seen, g.done.rest], [["a", "b"], 1]);
  assert.equal(g.cheer.close(), true, "クリックと × も同じ 1 件だけ");
  assert.deepEqual([g.seen, g.done.rest], [["a", "b", "c"], 0]);
  g.input({ type: "close" });
  assert.deepEqual([g.cheer.pending(), g.done.over, g.done.paused, g.state().turn], [false, 1, 0, turn]);
  g.input({ type: "close" });
  assert.equal(g.done.paused, 1);
  g.cheer.step(60000);
  assert.deepEqual(g.seen, ["a", "b", "c"], "閉じたものは二度と出ない");
});

test("窓やメニューが開いているときの Esc は、そちらだけを閉じる", () => {
  const g = setup();
  g.earn("a", "b");
  for (const key of ["mapOpen", "inventoryOpen", "alliesOpen"]) {
    g.view[key] = true;
    g.input({ type: "close" });
    assert.deepEqual([g.view[key], g.seen], [false, ["a"]], key);
  }
  g.view.overlay = true;
  g.input({ type: "close" });
  assert.deepEqual([g.done.back, g.seen], [1, ["a"]]);
  g.input({ type: "close" });
  assert.deepEqual(g.seen, ["a", "b"]);
});

test("隠れている間は閉じられず、戻ると同じ 1 件がそのまま続く", () => {
  const g = setup();
  g.earn("a", "b");
  g.view.hidden = true;
  g.cheer.step(60000);
  assert.equal(g.cheer.close(), false);
  g.input({ type: "close" });
  assert.equal(g.done.paused, 1, "見えないバナーではなく、いつものメニュー");
  g.view.hidden = false;
  g.cheer.step(100);
  assert.deepEqual([g.seen, g.done.rest], [["a"], 1], "出し直さない");
});

test("名乗ると短く見せてから次へ進む。見せている間は時間が止まることがあり、二度は名乗れない", () => {
  const g = setup();
  g.earn("a", "b");
  assert.equal(g.cheer.wear(), true);
  assert.equal(g.cheer.wear(), false);
  g.view.hidden = true;
  g.cheer.step(60000);
  g.view.hidden = false;
  g.cheer.step(ACHIEVEMENT_CHEER.wornMs - 1);
  assert.deepEqual([g.seen, g.done.worn], [["a"], ["a"]]);
  g.cheer.step(1);
  assert.deepEqual(g.seen, ["a", "b"]);
});

test("バナーを閉じても閉じなくても、同じ操作なら冒険の結果は変わらない", () => {
  const moves = [{ type: "move", dir: "e" }, { type: "attack" }, { type: "wait" }, { type: "move", dir: "s" }, { type: "attack" }];
  const play = (/** @type {string[]} */ ids, /** @type {boolean} */ closing) => {
    const g = setup();
    g.earn(...ids);
    for (const m of moves) { g.input(m); if (closing) g.cheer.close(); }
    return JSON.stringify(g.state());
  };
  const plain = play([], false);
  assert.equal(play(["a", "b"], false), plain);
  assert.equal(play(["a", "b"], true), plain);
});

test("冒険が終わったら、残りごと消える", () => {
  const g = setup();
  g.earn("a", "b");
  g.cheer.drop();
  g.cheer.step(60000);
  assert.deepEqual([g.cheer.pending(), g.seen], [false, ["a"]]);
});

test("クラスの解放: バナーをすべて閉じるとクラスの選択に移り、選んで先へ進める", () => {
  let s = lockClasses(fromAscii(FIELD, { rooms: [{ x: 1, y: 1, w: 8, h: 3 }] }));
  s.monsters = [];
  for (const species of ["mokori", "tsunousa", "karatoge"]) {
    s = reduce({ ...s, offer: { species, level: 6, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, shiny: false, x: 4, y: 1, skills: [] } }, { type: "recruit", accept: true });
  }
  const g = setup(s);
  g.earn("firstRecruit", "fullParty");
  assert.equal(g.view.cheerFirst, true);
  g.input({ type: "slot", index: 0 });
  g.input({ type: "move", dir: "e" });
  assert.equal(g.state(), s, "バナーの間は選択も移動もしない");
  g.view.overlay = true;
  g.input({ type: "confirm" });
  g.input({ type: "close" });
  assert.deepEqual([g.view.overlay, g.seen.length], [false, 1], "重ねた画面を先に閉じる");
  g.input({ type: "confirm" });
  g.input({ type: "close" });
  assert.deepEqual([g.view.cheerFirst, g.seen], [false, ["firstRecruit", "fullParty"]]);
  for (let i = 0; i < 3; i++) g.input({ type: "slot", index: i });
  assert.deepEqual([g.state().allyPick ?? null, g.state().allies.map((a) => a.role)], [null, ["tank", "attacker", "support"]]);
  const x = g.state().player.x;
  g.input({ type: "move", dir: "e" });
  assert.equal(g.state().player.x, x + 1);
});
