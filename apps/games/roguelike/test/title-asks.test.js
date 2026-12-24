// 「仲間と記録」の窓と、「はじめから」で続きが消えることの確認（GD 247 章）。フォーカスの見え方は実ブラウザで確認する
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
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
  const flow = createExpeditionFlow({ store, state: () => state, redraw, enabled: true, viewOnly: () => view.started, dungeons: () => dungeons });
  const title = createTitle({ view, state: () => state, setState: (s) => { state = s; }, fresh: () => createGame(2), discard: () => { discarded++; }, keep() {}, onBegin() {}, beforeNew: flow.beforeNew, names: { load: () => "ギン", save() {} }, redraw });
  const asks = createTitleAsks({ onOpenDex: () => { view.dexOpen = true; redraw(); }, onExpedition: flow.open, onTitleMenu: (ask) => { view.titleMenu = ask; redraw(); }, onStartOver: title.startOver, onCursor() {} });
  const pane = () => titleWindowPane(view, flow.isOpen());
  function redraw() {
    if (!asks) return;
    asks.update(view.titleMenu, titleWindowPane({ ...view, started: false }, flow.isOpen()) === view.titleMenu, "3F", view.started, view.started && view.pause === null ? "close" : "back");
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
  assert.ok(g.labels("hub").some((l) => l.startsWith("戻る")));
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
  g.flow.open("credits");
  g.route({ type: "close" });
  assert.equal(g.pane(), null);
  g.route({ type: "dex" });
  assert.equal(g.pane(), "dex");
  g.route({ type: "close" });
  assert.equal(g.pane(), null);
  Object.assign(g.view, { started: true, pause: 1, dexOpen: true }); // 冒険中のメニューから
  g.route({ type: "close" });
  assert.deepEqual([g.view.dexOpen, g.view.pause, g.view.titleMenu], [false, 1, null]);
});

/** ストックに 1 体いて、冒険を始めたところ */
function running() {
  const g = setup();
  Object.assign(g.view, { started: true, resumable: false });
  return g;
}

test("冒険中は「記録」のキーとボタンで同じ窓が開き、4 つの画面から順に戻れる。冒険は変わらない", () => {
  const g = running();
  const before = g.state(), copy = JSON.stringify(before);
  g.route({ type: "dex" });
  assert.deepEqual([g.view.titleMenu, g.view.dexOpen], ["hub", false]);
  assert.ok(g.labels("hub").some((l) => l.startsWith("閉じる")));
  for (const name of ["仲間", "図鑑", "実績", "記録"]) {
    assert.equal(g.focused(), name);
    g.route({ type: "confirm" });
    assert.deepEqual([g.view.dexOpen, g.flow.view().panel?.kind], name === "図鑑" ? [true, undefined] : [false, { 仲間: "stock", 実績: "achievements", 記録: "history" }[name]], name);
    assert.ok(outside(g));
    g.route({ type: "close" });
    assert.deepEqual([g.view.titleMenu, g.view.dexOpen, g.flow.isOpen(), g.focused()], ["hub", false, false, name]);
    g.route(move("s"));
  }
  for (const type of /** @type {const} */ (["wait", "attack", "map", "help", "sound"])) g.route({ type }); // 窓の下には届かない
  assert.deepEqual([g.view.titleMenu, g.view.help, g.view.soundOpen], ["hub", null, false]);
  assert.ok(outside(g));
  g.route({ type: "close" });
  assert.equal(g.view.titleMenu, null);
  assert.ok(!outside(g));
  g.route({ type: "dex" });
  g.route({ type: "dex" });
  assert.equal(g.view.titleMenu, null, "同じキーでも閉じる");
  assert.equal(g.state(), before);
  assert.equal(JSON.stringify(g.state()), copy);
});

test("ひと休みから開いた「仲間と記録」は、閉じるとひと休みに戻る", () => {
  const g = running();
  Object.assign(g.view, { pause: 3, titleMenu: "hub" });
  g.redraw();
  assert.ok(g.labels("hub").some((l) => l.startsWith("戻る")));
  g.route({ type: "close" });
  assert.deepEqual([g.view.titleMenu, g.view.pause], [null, 3]);
});

test("冒険中は見るだけ: お別れ・称号の変更はできず、連れて行く仲間も選べない。タイトルではできる", () => {
  for (const started of [true, false]) {
    const stock = [{ id: 1, species: "mokori", ivs: { hp: 8, atk: 9, def: 10, spd: 11, luk: 12 }, shiny: false, name: "もこ" }];
    /** @type {any} */
    let kept = { ...emptyExpeditions(), stock, nextId: 2 };
    const store = /** @type {any} */ ({ load: () => kept, save: (/** @type {any} */ next) => { kept = next; return true; } });
    const flow = createExpeditionFlow({ store, state: () => createGame(1), redraw() {}, enabled: true, viewOnly: () => started });
    flow.open("stock");
    flow.inspect(stock[0].id);
    assert.equal(flow.view().panel?.kind, "details");
    assert.equal(flow.view().canManage, !started);
    flow.askFarewell();
    flow.farewell();
    assert.equal(kept.stock.length, started ? 1 : 0);
    flow.open("stock");
    flow.pickDeparture(stock[0].id);
    assert.deepEqual([flow.view().panel?.kind, flow.view().party], ["stock", []]);
    flow.open("achievements");
    flow.openTitles();
    assert.equal(flow.view().panel?.kind, started ? "achievements" : "titles");
  }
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
