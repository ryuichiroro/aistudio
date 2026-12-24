// 主人公を選ぶ画面（GD 249 章）: 出る順番、決定 1 回で進む・戻る、覚えるのは出発したときだけ、キーの操作、名前だけの窓、入れ替えの一覧。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { createGame } from "../src/core/reduce.js";
import { DUNGEONS } from "../src/data/dungeons.js";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { HERO_KITS } from "../src/data/heroes.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createHeroLookStore, createTitle, lastHero } from "../src/input/title.js";
import { readStart } from "../src/start.js";
import { createExpeditionPanel } from "../src/ui/expeditions.js";
import { createLearnDialog } from "../src/ui/learn.js";
import { createNameEntry } from "../src/ui/name-entry.js";
import { ButtonEl, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

/** @param {{ many?: boolean, stock?: boolean, enabled?: boolean, resumable?: boolean }} [options] */
function open({ many = false, stock = false, enabled = true, resumable = true } = {}) {
  /** @type {Map<string, string>} */
  const data = new Map();
  const storage = { getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); } };
  const looks = createHeroLookStore(storage);
  looks.save("B");
  const store = createExpeditionStore(storage);
  const mate = { id: 1, species: "karatoge", ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, shiny: false, name: "" };
  if (stock) assert.ok(store.save({ ...store.load(), nextId: 2, stock: [mate] }));
  const old = createGame(5, { hero: "B" });
  let state = old;
  /** @type {string[]} */
  const calls = [];
  const view = /** @type {any} */ ({ started: false, resumable, naming: null, titleMenu: null, facing: "s" });
  const flow = createExpeditionFlow(/** @type {any} */ ({ store, state: () => state, redraw() {}, enabled, hero: () => lastHero(looks), resumable: () => view.resumable, dungeons: () => (many ? DUNGEONS : DUNGEONS.slice(0, 1)) }));
  const title = createTitle({ view, looks, names: { load: () => "ギン", save() {} }, state: () => state, setState: (s) => { state = s; }, fresh: () => createGame(6, { hero: lastHero(looks) }), discard: () => calls.push("discard"), keep() {}, onBegin: () => calls.push("begin"), beforeNew: flow.beforeNew, redraw() {} });
  const kind = () => flow.view().panel?.kind;
  return { flow, title, view, looks, calls, kind, old, state: () => state };
}

test("主人公は、ダンジョンのあと・仲間の前に選ぶ。前に選んだ主人公のまま、決定 1 回で進む", () => {
  const g = open({ many: true, stock: true });
  g.title.restart();
  assert.equal(g.kind(), "dungeon");
  g.flow.pickDungeon("hard");
  assert.deepEqual([g.kind(), g.flow.view().hero], ["hero", "B"]);
  g.flow.input({ type: "confirm" });
  assert.equal(g.kind(), "departure");
  g.flow.depart();
  assert.deepEqual([g.state().hero, g.state().dungeon, g.state().seed, g.calls], ["B", "hard", 6, ["discard", "begin"]]);
});

test("ダンジョンも仲間も選ばないときも出る。?debug では出さず、前に選んだ主人公で始まる", () => {
  const g = open();
  g.title.restart();
  assert.equal(g.kind(), "hero");
  g.flow.input({ type: "slot", index: 0 });
  assert.deepEqual([g.flow.view().hero, g.looks.load(), g.kind()], ["A", "B", "hero"], "選び替えただけでは覚えない");
  g.flow.pickHero();
  assert.deepEqual([g.state().hero, g.view.heroLook, g.looks.load(), g.view.started, g.flow.isOpen()], ["A", "A", "A", true, false]);
  const debug = open({ enabled: false, resumable: false });
  debug.title.confirm();
  assert.deepEqual([debug.kind(), debug.view.started], [undefined, true]);
  for (const search of ["?debug=boss", "?debug=nushi", "?seed=4", ""]) assert.equal(readStart(search).newGame(4, "A").hero, "A", search);
});

test("戻ると前の画面へ。やめても、保存した続きと、その絵と、前に選んだ主人公は変わらない", () => {
  const g = open({ many: true, stock: true });
  g.title.restart();
  g.flow.pickDungeon("normal");
  g.flow.chooseHero("A");
  g.flow.pickHero();
  g.flow.close();
  assert.deepEqual([g.kind(), g.flow.view().hero], ["hero", "A"]);
  g.flow.close();
  assert.equal(g.kind(), "dungeon");
  g.flow.close();
  assert.deepEqual([g.kind(), g.state() === g.old, g.view.resumable, g.view.heroLook, g.looks.load(), g.calls], [undefined, true, true, "B", "B", []]);
  g.title.confirm();
  assert.deepEqual([g.state() === g.old, g.view.started, g.kind()], [true, true, undefined], "続きからでは出さない");
  const one = open();
  one.title.restart();
  one.flow.close();
  assert.deepEqual([one.kind(), one.calls], [undefined, []]);
});

test("画面: 移動キーで選び替え、フォーカスは決定のまま。戦い方の行は 3 つで、押すと全文が開く", () => {
  const g = open();
  const panel = createExpeditionPanel(g.flow, /** @type {any} */ ({ attach() {} }), () => {}, () => {}, () => {});
  const root = /** @type {any} */ (panel.element);
  const draw = () => { panel.update(g.old, /** @type {any} */ ({ dex: {}, highScores: [], achieved: [], perksOff: [], titles: { owned: [], worn: null, missing: 0 } })); panel.settle(); };
  g.title.restart();
  draw();
  const ok = /** @type {any} */ (document.activeElement);
  assert.match(ok.textContent, /この主人公で進む/);
  /** @param {string} code @param {boolean} [repeat] */
  const key = (code, repeat = false) => {
    const did = { stopped: false, prevented: false };
    for (const run of root.handlers.keydown) run({ code, key: code, repeat, target: document.activeElement, preventDefault() { did.prevented = true; }, stopPropagation() { did.stopped = true; } });
    return did;
  };
  for (const id of ["C", "A"]) {
    assert.ok(key("ArrowRight").stopped);
    draw();
    assert.equal(g.flow.view().hero, id);
  }
  assert.deepEqual([g.flow.view().hero, document.activeElement === ok], ["A", true]);
  assert.deepEqual(key("Enter", true), { stopped: true, prevented: true }, "押したままの Enter では決めない");
  assert.deepEqual(key("Enter"), { stopped: true, prevented: false }, "ボタンが受けた Enter で二重に進まない");
  const buttons = root.all().filter((/** @type {unknown} */ el) => el instanceof ButtonEl);
  assert.equal(buttons.filter((/** @type {any} */ b) => b.dataset.hero).length, HERO_CHOICES.length);
  const rows = buttons.filter((/** @type {any} */ b) => b.dataset.heroKit);
  assert.deepEqual(rows.map((/** @type {any} */ b) => b.dataset.heroKit), Object.values(HERO_KITS).flatMap(() => ["特性", "専用技", "弱点"]));
  for (const text of Object.values(HERO_KITS).flatMap((k) => [k.trait.brief, k.brief, k.weak.brief])) assert.ok([...text].length <= 24, text);
  rows[0].click();
  assert.equal(rows[0].getAttribute("aria-expanded"), "true");
  ok.click();
  assert.equal(g.view.started, true);
});

test("名前の窓は名前だけで、見た目は選ばない", () => {
  /** @type {unknown[][]} */
  const names = [];
  const entry = createNameEntry({ onName: (...args) => { names.push(args); } });
  const root = /** @type {any} */ (entry.element);
  const input = root.all().find((/** @type {any} */ el) => el.id === "hero-name");
  input.blur = () => {};
  input.select = () => {};
  entry.update({ naming: "first", heroName: null });
  assert.doesNotMatch(root.textContent, /見た目|姿/);
  const buttons = root.all().filter((/** @type {unknown} */ el) => el instanceof ButtonEl);
  assert.equal(buttons.length, 2, "戻ると決定だけ");
  input.value = "ギン";
  buttons.find((/** @type {any} */ b) => /この名前/.test(b.textContent)).click();
  assert.deepEqual(names, [["ギン"]]);
});

test("技の入れ替えの画面には専用技を並べず、選んだ技の枠を忘れる", () => {
  /** @type {(number | null)[]} */
  const forgot = [];
  const dialog = createLearnDialog({ onLearn: (i) => { forgot.push(i); } });
  const s = fromAscii(["###", "#@#", "###"]);
  s.hero = "A";
  s.player.skills = ["stepslash", "rockbreak", "whirl", "shove", "glare", "shell"].map((id) => ({ id, cd: 0 }));
  s.skillOffer = { who: "player", skill: "windblade" };
  /** @type {any} */ (dialog.element).querySelectorAll = () => []; // 行の高さをそろえる計算は、ブラウザで確かめる
  dialog.update(s, false);
  const root = /** @type {any} */ (dialog.element);
  assert.doesNotMatch(root.textContent, /踏み込み斬り/);
  root.all().find((/** @type {any} */ el) => el instanceof ButtonEl && /岩くだき/.test(el.textContent)).click();
  assert.deepEqual(forgot, [1]);
});
