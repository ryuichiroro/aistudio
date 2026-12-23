// 仲間の順番を、並べたい順に押して決める（GD 248 章）: 押し方、やめ方、キー、仲間欄（PC・スマホ）と出発前の見え方、途中セーブ。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { orderBy, reorderAllies } from "../src/core/ally-order.js";
import { createGame } from "../src/core/new-game.js";
import { lockClasses } from "../src/core/class-lock.js";
import { reduce } from "../src/core/reduce.js";
import { ALLY_ORDER_ID, ALLY_ORDER_TEXT as T } from "../src/data/achievements.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createAllyOrder } from "../src/input/order-pick.js";
import { createInputRouter } from "../src/input/router.js";
import { createRunSave } from "../src/input/run-save.js";
import { createAllyPanel } from "../src/ui/ally-panel.js";
import { createExpeditionPanel } from "../src/ui/expeditions.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
beforeEach(installDom);
afterEach(removeDom);
const el = (/** @type {unknown} */ e) => /** @type {El} */ (e);
const tooltip = /** @type {any} */ ({ attach() {} });
const FIELD = ["#######", "#@MUK.#", "#.....#", "#######"];
const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] };
const marks = (/** @type {El} */ root) => root.all().flatMap((e) => e.dataset.orderMark ?? []);
const swap = (/** @type {El} */ root) => root.all().find((e) => e.dataset.allyOrder !== undefined);
const focused = () => /** @type {any} */ (globalThis).document.activeElement;
function memory() {
  const kept = new Map();
  return { getItem: (/** @type {string} */ k) => kept.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { kept.set(k, v); }, removeItem: (/** @type {string} */ k) => { kept.delete(k); } };
}

/** main.js と同じつなぎ方で、入力・順番選び・仲間欄だけを動かす @param {GameState} first @param {{ phone?: boolean, done?: string[] }} [options] */
function setup(first = fromAscii(FIELD, ROOM), { phone = false, done = [ALLY_ORDER_ID] } = {}) {
  let state = first;
  const calls = /** @type {string[]} */ ([]);
  const view = /** @type {any} */ ({
    started: true, naming: null, help: null, pause: null, foot: null, aiming: null, skillAim: null, equipPick: null, sheet: null, phone,
    soundOpen: false, dexOpen: false, mapOpen: false, inventoryOpen: false, alliesOpen: false, turning: false, facing: "e", menu: false,
  });
  const closeMenus = () => { view.menu = false; };
  const select = () => {};
  const redraw = () => { order.sync(); panel.update(state, view, phone); };
  const order = createAllyOrder({ state: () => state, view, achieved: () => done, windowOpen: () => view.menu || view.sheet !== null, commit: (ids) => route({ type: "allyOrder", ids }), redraw, select });
  const closed = { isOpen: () => false, close() {} };
  const route = createInputRouter(/** @type {any} */ ({
    state: () => state, setState: (/** @type {GameState} */ s) => { state = s; }, save: () => calls.push("save"), achieved: () => done, order, view, select, redraw, closeMenus, clicks: { stop: () => false }, expeditions: closed,
    screen: { menu: closed, popup: closed, holding: () => false }, pause: { open: () => calls.push("pause") }, closeCheer: () => false, closeSign: () => false,
    commands: { overlayOpen: () => view.sheet !== null, handleUi() {}, chooseItem: (/** @type {number} */ i) => calls.push(`item${i}`), cycleTactic: (/** @type {number | null} */ id) => calls.push(`tactic${id}`), learnInput() {}, offerPick: { input() {} } },
    dispatch: (/** @type {any} */ a) => { state = reduce(state, a); redraw(); },
  }));
  const panel = createAllyPanel(/** @type {any} */ ({ onInput: route, achieved: () => done, order }), (id) => calls.push(`sheet${id}`), tooltip);
  redraw();
  const root = el(panel.element);
  return {
    calls, view, root, order, input: route, redraw, state: () => state, set: (/** @type {Partial<GameState>} */ s) => { state = { ...state, ...s }; redraw(); }, ids: () => state.allies.map((a) => a.id),
    start: () => /** @type {El} */ (swap(root)).click(),
    card: (/** @type {number} */ id) => /** @type {El} */ (root.all().find((e) => e.dataset.allyId === String(id))),
  };
}

for (const phone of [false, true]) {
  const where = phone ? "スマホ" : "PC";
  test(`${where}: 3 体を 3→1→2 の順に押すとその並びになり、最後の 1 体を押すまで変わらない。フォーカスは最初のカードから「順番」へ`, () => {
    const g = setup(undefined, { phone });
    const [a, b, c] = g.ids(), before = g.state();
    g.start();
    assert.equal(focused().dataset.orderCard, String(a));
    assert.ok(g.root.textContent.includes(T.guide(1)) && swap(g.root)?.textContent === T.cancel);
    assert.deepEqual(marks(g.root), ["0", "0", "0"]);
    g.card(c).click();
    g.card(a).click();
    assert.ok(g.root.textContent.includes(T.guide(3)));
    assert.deepEqual(marks(g.root), ["2", "0", "1"]);
    assert.equal(g.state(), before);
    g.redraw();
    assert.deepEqual(marks(g.root), ["2", "0", "1"], "描き直しでは消えない");
    g.card(b).click();
    assert.deepEqual([g.ids(), g.calls, marks(g.root)], [[c, a, b], ["save"], []]);
    assert.deepEqual([g.state().turn, g.state().rng], [before.turn, before.rng]);
    assert.equal(focused(), swap(g.root));
    assert.equal(swap(g.root)?.textContent, T.button);
  });

  test(`${where}: 並べる間はステータスも作戦も動かず、作戦のボタンは隠れる。終わると前と同じ`, () => {
    const g = setup(undefined, { phone });
    const [a, b] = g.ids();
    g.start();
    const hidden = () => g.root.querySelectorAll().filter((x) => x.style.visibility === "hidden").length;
    assert.equal(hidden(), 4, "「全員」と 3 体の作戦");
    g.card(b).click();
    g.input({ type: "tactic", id: null });
    assert.deepEqual(g.calls, []);
    g.start(); // 同じ所の「やめる」
    assert.deepEqual([hidden(), marks(g.root).length, focused()], [0, 0, swap(g.root)]);
    g.card(a).click();
    g.card(a).querySelectorAll()[0].click();
    assert.deepEqual(g.calls, [`sheet${a}`, `tactic${a}`]);
  });

  test(`${where}: 解放前は「順番」が出ない。変えられないときは押すと理由が出て、並べる状態にならない`, () => {
    assert.equal(swap(setup(undefined, { phone, done: [] }).root), undefined);
    const alone = fromAscii(["#####", "#@M.#", "#####"]);
    const foe = fromAscii(["########", "#@MU..m#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
    for (const [state, why] of /** @type {const} */ ([[alone, T.alone], [foe, T.enemy]])) {
      const g = setup(state, { phone });
      g.start();
      assert.equal(g.root.all().find((e) => e.attributes.role === "status")?.textContent, why);
      assert.equal(g.order.active(), false);
    }
    const none = setup(undefined, { phone });
    none.set({ allies: [] });
    assert.equal(swap(none.root), undefined, "仲間がいなければ出さない");
  });
}

test("2 体は 2 体とも押して決まる。番号の付いたカードを押すと外れ、後ろが詰まる。今と同じ並びなら何も変えない", () => {
  const two = setup(fromAscii(["#####", "#@MU#", "#####"]));
  const [a, b] = two.ids();
  two.start();
  two.card(b).click();
  assert.deepEqual(two.ids(), [a, b]);
  two.card(a).click();
  assert.deepEqual(two.ids(), [b, a]);
  const g = setup();
  const [x, y, z] = g.ids(), before = g.state();
  g.start();
  g.card(z).click();
  g.card(y).click();
  g.card(z).click();
  assert.deepEqual(marks(g.root), ["0", "1", "0"]);
  g.card(y).click();
  for (const id of [x, y, z]) g.card(id).click();
  assert.deepEqual([g.state() === before, g.order.active(), g.calls], [true, false, []]);
});

test("Esc・ターンの進行・敵・顔ぶれ・ほかの窓や持ち物で、元の並びのままやめる。Esc でメニューは開かない", () => {
  const foe = fromAscii(["#######", "#@MUKm#", "#######"]).monsters;
  /** @type {[string, (g: ReturnType<typeof setup>) => void][]} */
  const ways = [
    ["Esc", (g) => g.input({ type: "close" })], ["足踏み", (g) => g.input({ type: "wait" })], ["敵", (g) => g.set({ monsters: foe })],
    ["窓", (g) => { g.view.menu = true; g.redraw(); }], ["地図", (g) => g.input({ type: "map" })], ["持ち物", (g) => g.input({ type: "inventory" })],
  ];
  for (const [name, leave] of ways) {
    const g = setup(), ids = g.ids();
    g.start();
    g.card(ids[2]).click();
    leave(g);
    assert.deepEqual([g.order.active(), g.ids(), g.calls], [false, ids, []], name);
  }
  const g = setup();
  g.start();
  g.set({ allies: g.state().allies.slice(0, 2) });
  assert.equal(g.order.active(), false, "顔ぶれ");
  g.input({ type: "close" });
  assert.deepEqual(g.calls, ["pause"], "並べていなければ Esc は前と同じ");
});

test("1〜3 キーは今の並びの上からのカード。並べていないときは前と同じ", () => {
  const g = setup();
  const [a, b, c] = g.ids();
  g.view.inventoryOpen = true;
  g.start();
  for (const index of [2, 3, 0, 1]) g.input({ type: "slot", index });
  assert.deepEqual([g.ids(), g.calls], [[c, a, b], ["save"]]);
  g.input({ type: "slot", index: 0 });
  g.view.inventoryOpen = false;
  g.view.alliesOpen = true;
  g.input({ type: "slot", index: 0 });
  assert.deepEqual(g.calls, ["save", "item0", `tactic${c}`]);
});

test("未解放・敵が見える・選択待ち・id の過不足と重複では、並びが変わらない", () => {
  const state = fromAscii(FIELD, ROOM);
  const [a, b, c] = state.allies.map((x) => x.id), done = [ALLY_ORDER_ID];
  assert.equal(reorderAllies(state, [], [c, b, a]), state);
  for (const ids of [[c, b], [c, b, a, a], [c, c, a], [c, b, 999], [a, b, c]]) assert.equal(reorderAllies(state, done, ids), state, ids.join());
  const seen = { ...state, monsters: fromAscii(["#######", "#@MUKm#", "#######"]).monsters };
  assert.equal(reorderAllies(seen, done, [c, b, a]), seen);
  const waiting = { ...state, stairsPrompt: true };
  assert.equal(reorderAllies(waiting, done, [c, b, a]), waiting);
  const g = setup(waiting);
  g.start();
  assert.equal(g.order.active(), false);
  assert.deepEqual(orderBy([1, 2, 3], [3, 1, 2], (n) => n), [3, 1, 2]);
});

/** 出発前の仲間選びを、画面ごと動かす @param {string[]} done */
function departure(done) {
  const storage = memory(), store = createExpeditionStore(storage);
  const stock = ["mokori", "tsunousa", "karatoge"].map((species, i) => ({ id: i + 1, species, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, nushi: false, name: "", title: 0 }));
  store.save(/** @type {any} */ ({ ...store.load(), stock, nextId: 4 }));
  let state = lockClasses(createGame(7)), began = false;
  const records = () => /** @type {any} */ ({ dex: {}, highScores: [], achieved: done, perksOff: [], titles: [] });
  /** @type {ReturnType<typeof createExpeditionPanel> | null} */
  let panel = null;
  const flow = createExpeditionFlow({ store, state: () => state, redraw: () => panel?.update(state, records()), enabled: true, achieved: () => done, slots: () => 3, classLocked: () => true });
  panel = createExpeditionPanel(flow, tooltip, () => {}, () => {}, () => {});
  flow.beforeNew((prepare) => { const next = prepare?.(state); if (!next) return false; state = next; began = true; return true; });
  for (const id of [1, 2, 3]) flow.pickDeparture(id);
  const root = el(panel.element);
  return { flow, root, storage, state: () => state, began: () => began, ids: () => flow.view().party.map((p) => p.entry.id), member: (/** @type {number} */ id) => /** @type {El} */ (root.all().find((e) => e.dataset.departMember === String(id))) };
}

test("出発前: 小さいカードを押して決めた並びで冒険が始まり、途中セーブから再開しても同じ", () => {
  const g = departure([ALLY_ORDER_ID]);
  assert.deepEqual(marks(g.root), ["1", "2", "3"], "いつも今の並びが分かる");
  const button = /** @type {El} */ (swap(g.root));
  assert.ok(parseInt(button.style.minHeight, 10) >= 44 && parseInt(g.member(1).style.minHeight, 10) >= 44);
  button.click();
  assert.equal(focused(), g.member(1));
  g.member(3).click();
  g.flow.input({ type: "slot", index: 0 });
  assert.deepEqual([marks(g.root), g.ids()], [["2", "0", "1"], [1, 2, 3]]);
  g.member(2).click();
  assert.deepEqual([marks(g.root), g.ids()], [["1", "2", "3"], [3, 1, 2]]);
  g.flow.depart();
  assert.ok(g.began());
  const species = ["karatoge", "mokori", "tsunousa"];
  assert.deepEqual(g.state().allies.map((a) => a.species), species);
  createRunSave(true, g.storage).save(g.state(), []);
  assert.deepEqual(createRunSave(true, g.storage).load().saved?.allies.map((a) => a.species), species);
});

test("出発前: 戻る・Esc は並べるのをやめるだけで仲間は外れない。「外す」は並べるのをやめてから働く。未解放でもカードは出る", () => {
  const g = departure([ALLY_ORDER_ID]);
  for (const leave of [() => g.flow.close(), () => g.flow.input({ type: "close" })]) {
    g.flow.order.toggle();
    g.member(3).click();
    leave();
    assert.deepEqual([g.flow.order.active(), g.ids(), g.flow.view().panel?.kind], [false, [1, 2, 3], "departure"]);
  }
  g.flow.order.toggle();
  g.flow.pickDeparture(2);
  assert.deepEqual([g.flow.order.active(), g.ids()], [false, [1, 3]]);
  g.flow.close();
  assert.deepEqual(g.ids(), [1], "並べていなければ、戻るは前と同じ");
  const locked = departure([]);
  assert.deepEqual([marks(locked.root), swap(locked.root)], [["1", "2", "3"], undefined]);
  locked.flow.reorderDeparture([3, 2, 1]);
  assert.deepEqual(locked.ids(), [1, 2, 3]);
});
