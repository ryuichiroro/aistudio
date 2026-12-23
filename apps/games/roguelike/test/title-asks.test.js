// 「仲間と記録」の窓と、「はじめから」で続きが消えることの確認（GD 247 章）。フォーカスの見え方は実ブラウザで確認する
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { DUNGEONS } from "../src/data/dungeons.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { closesOutside } from "../src/input/outside.js";
import { createInputRouter } from "../src/input/router.js";
import { createTitle } from "../src/input/title.js";
import { createTitleAsks } from "../src/ui/title-asks.js";
import { titleWindowPane } from "../src/ui/title-window.js";
import { El, installDom, removeDom } from "./fake-dom.js";

before(installDom);
after(removeDom);

/** @param {{ resumable?: boolean, dungeons?: typeof DUNGEONS }} [options] */
function setup({ resumable = true, dungeons = DUNGEONS.slice(0, 1) } = {}) {
  let state = createGame(1);
  let discarded = 0;
  const view = /** @type {any} */ ({ started: false, resumable, naming: null, heroName: null, help: null, soundOpen: false, dexOpen: false, pause: null, titleMenu: null, lastRank: -1, facing: "s" });
  const store = createExpeditionStore({ getItem: () => null, setItem() {} });
  const flow = createExpeditionFlow({ store, state: () => state, redraw, enabled: true, dungeons: () => dungeons });
  const title = createTitle({ view, state: () => state, setState: (s) => { state = s; }, fresh: () => createGame(2), discard: () => { discarded++; }, keep() {}, onBegin() {}, beforeNew: flow.beforeNew, names: { load: () => "ギン", save() {} }, redraw });
  const asks = createTitleAsks({ onOpenDex: () => { view.dexOpen = true; redraw(); }, onExpedition: flow.open, onTitleMenu: (ask) => { view.titleMenu = ask; redraw(); }, onStartOver: title.startOver, onCursor() {} });
  const pane = () => titleWindowPane(view, flow.isOpen());
  function redraw() {
    if (!asks) return;
    asks.update(view.started ? null : view.titleMenu, pane() === view.titleMenu, "3F");
    asks.settle();
  }
  const route = createInputRouter(/** @type {any} */ ({ state: () => state, view, expeditions: flow, title, redraw, select() {}, closeMenus() {}, clicks: { stop: () => false }, screen: { titleInput: asks.input, dexBack: () => false } }));
  const focused = () => /** @type {any} */ (document.activeElement)?.textContent;
  /** @param {"hub" | "restart"} ask */
  const labels = (ask) => /** @type {El} */ (/** @type {any} */ (asks.elements[ask])).querySelectorAll().map((b) => b.textContent);
  return { view, flow, title, pane, route, focused, labels, redraw, state: () => state, discarded: () => discarded };
}
const move = (/** @type {"n" | "s" | "w"} */ dir) => /** @type {const} */ ({ type: "move", dir });
const outside = (/** @type {ReturnType<typeof setup>} */ g) => closesOutside(g.state(), g.view, { expeditions: g.flow.isOpen(), registering: false, overlay: false });

test("4 つの画面は「仲間と記録」から開き、閉じると戻って、押したボタンが選ばれている", () => {
  const g = setup();
  g.view.titleMenu = "hub";
  g.redraw();
  const buttons = ["仲間", "図鑑", "実績", "記録"];
  assert.deepEqual(g.labels("hub").filter((l) => !l.startsWith("戻る")), buttons);
  for (const [i, name] of buttons.entries()) {
    assert.equal(g.focused(), name);
    g.route({ type: "confirm" });
    assert.equal(g.pane(), name === "図鑑" ? "dex" : "expeditions", name);
    if (name !== "図鑑") assert.equal(g.flow.view().panel?.kind, { 仲間: "stock", 実績: "achievements", 記録: "history" }[name]);
    if (name === "実績") { g.flow.openTitles(); g.route({ type: "close" }); assert.equal(g.flow.view().panel?.kind, "achievements"); }
    assert.ok(outside(g));
    g.route({ type: "close" });
    assert.deepEqual([g.pane(), g.focused()], ["hub", name]);
    g.route(move("s"));
    assert.equal(g.focused(), buttons[(i + 1) % buttons.length], "端では回る");
  }
  assert.ok(outside(g));
  g.route({ type: "close" });
  assert.equal(g.pane(), null);
  assert.ok(!outside(g));
});

test("ほかの入口から開いた画面は、閉じると元の場所に戻る", () => {
  const g = setup();
  for (const kind of /** @type {const} */ (["titles", "credits"])) {
    g.flow.open(kind);
    g.route({ type: "close" });
    assert.equal(g.pane(), null, kind);
  }
  g.route({ type: "dex" });
  assert.equal(g.pane(), "dex");
  g.route({ type: "close" });
  assert.equal(g.pane(), null);
  Object.assign(g.view, { started: true, pause: 1, dexOpen: true }); // 冒険中のメニューから
  g.route({ type: "close" });
  assert.deepEqual([g.view.dexOpen, g.view.pause, g.view.titleMenu], [false, 1, null]);
});

test("続きがすぐ消えるときだけ確認が出る。最初は「やめる」を選んでいて、やめると続きが残る", () => {
  const g = setup();
  g.title.restart();
  assert.deepEqual([g.pane(), g.focused(), g.discarded()], ["restart", "やめる", 0]);
  g.route({ type: "confirm" });
  assert.deepEqual([g.pane(), g.view.started, g.view.resumable, g.discarded(), g.state().seed], [null, false, true, 0, 1]);
  g.title.restart();
  g.route({ type: "close" });
  assert.deepEqual([g.pane(), g.view.resumable, g.discarded()], [null, true, 0]);
  g.title.restart();
  g.route(move("w"));
  g.route({ type: "confirm" });
  assert.deepEqual([g.pane(), g.view.started, g.view.titleMenu, g.discarded(), g.state().seed], [null, true, null, 1, 2]);

  const fresh = setup({ resumable: false });
  fresh.title.restart();
  assert.deepEqual([fresh.view.started, fresh.view.titleMenu], [true, null], "続きがなければ、すぐ始まる");
  const pick = setup({ dungeons: DUNGEONS });
  pick.title.restart();
  assert.deepEqual([pick.flow.view().panel?.kind, pick.view.titleMenu], ["dungeon", null], "選ぶ画面が出るなら、今の流れのまま");
  pick.flow.pickDungeon(DUNGEONS[0].id);
  assert.deepEqual([pick.view.started, pick.discarded()], [true, 1]);
});
