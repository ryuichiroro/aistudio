// 仲間カードのボタン（GD 237 章）: 文言・押した相手・種類・更新の前後の数字。大きさと位置はブラウザで確かめる。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { clearEntry, emptyExpeditions, recordClear } from "../src/core/expeditions.js";
import { EXPEDITIONS, EXPEDITION_TEXT as T } from "../src/data/expeditions.js";
import { CARD_TEXT } from "../src/data/monster-card.js";
import { STAT_KEYS } from "../src/data/rules.js";
import { TEXT } from "../src/data/view.js";
import { createExpeditionFlow, createExpeditionStore } from "../src/input/expeditions.js";
import { createExpeditionPanel } from "../src/ui/expeditions.js";
import { phrases, twoLineWidth } from "../src/ui/phrase.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

const flat = (/** @type {number} */ n) => ({ hp: n, atk: n, def: n, spd: n, luk: n });
const stock = [1, 2].map((id) => ({ id, species: "nehori", name: `前の子${id}`, shiny: false, ivs: flat(6) }));

/** クリアした冒険と 2 体のストックで画面を作る。仲間は 新しい子・更新できる子・伸びていない子 */
function open(/** @type {"register" | "stock"} */ kind, /** @type {(allies: any[]) => void} */ change = () => {}) {
  const state = fromAscii(["#######", "#@MUK.#", "#######"]);
  const [fresh, grown, same] = state.allies;
  Object.assign(fresh, { ivs: flat(5) });
  Object.assign(grown, { stockId: 1, ivs: { hp: 7, atk: 15, def: 6, spd: 3, luk: 8 } });
  Object.assign(same, { stockId: 2, ivs: flat(6) });
  change(state.allies);
  Object.assign(state, { adventureId: "run", status: "cleared", events: [{ kind: "defeat", at: state.player, id: 99, boss: true, species: "ooguro2" }] });
  const data = new Map();
  const store = createExpeditionStore({ getItem: (key) => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } });
  const entry = clearEntry(state, 1, 1);
  assert.ok(entry);
  store.save(recordClear({ ...emptyExpeditions(), stock, nextId: 3 }, entry));
  const flow = createExpeditionFlow(/** @type {any} */ ({ store, state: () => state, redraw() {}, select() {}, enabled: true, slots: () => 1, stockLevel: () => 1, dungeons: () => [], achieved: () => [], classLocked: () => false }));
  flow.cleared(1);
  flow.open(kind);
  const panel = createExpeditionPanel(flow, /** @type {any} */ ({ attach() {} }), /** @type {any} */ (() => {}), () => {}, () => {});
  const root = /** @type {El} */ (/** @type {unknown} */ (panel.element));
  const draw = () => { panel.update(state, /** @type {any} */ ({ dex: {}, highScores: [], achieved: [], perksOff: [], titles: [] })); return root.all().filter((e) => e.dataset.card !== undefined); };
  return { state, store, flow, root, draw, cards: draw() };
}
/** @param {El} card カードのただ 1 つのボタン */
function only(card) {
  const buttons = card.querySelectorAll();
  assert.equal(buttons.length, 1);
  assert.equal(card.children.at(-1), buttons[0], "カードのいちばん下にある");
  return /** @type {any} */ (buttons[0]);
}
const kinds = (/** @type {any} */ button) => button.className.split(" ");

test("連れて帰る画面: 条件に合った文言のボタンが 1 つだけ出て、読み上げでは仲間の名前も伝わる", () => {
  const { state, cards } = open("register", (allies) => { allies[0].fuse = undefined; });
  assert.deepEqual(cards.map((c) => only(c).textContent), ["この子を連れて帰る", "個体値を更新する", T.registrationAction.alreadyStocked]);
  assert.deepEqual(cards.map((c) => only(c).getAttribute("aria-disabled")), [null, null, "true"]);
  cards.forEach((c, i) => assert.ok(only(c).getAttribute("aria-label").startsWith(only(c).textContent)));
  assert.ok(only(cards[0]).getAttribute("aria-label").includes("モコリ"), state.allies[0].species);
  const unknown = open("register", (allies) => { allies[0].fuse = 2; delete allies[0].joinedIvs; }).cards[0];
  assert.equal(only(unknown).getAttribute("aria-disabled"), "true");
  assert.ok(unknown.textContent.includes(T.registerUnknownIvs));
});

test("連れて帰るボタンで、そのカードの仲間が保存される", () => {
  const { state, store, cards } = open("register");
  only(cards[0]).click();
  const saved = store.load().stock;
  assert.equal(saved.length, 3);
  assert.deepEqual([saved[2].species, saved[2].ivs], [state.allies[0].species, flat(5)]);
});

test("更新の前後の数字は、更新で実際に保存される個体値と同じ（上限で止まる能力も、下がった能力も）", () => {
  const { store, cards } = open("register");
  const card = cards[1];
  assert.ok(card.textContent.includes(T.updateNote));
  const own = card.all().map((e) => e.own);
  only(card).click();
  const after = store.load().stock.find((e) => e.id === 1)?.ivs;
  assert.deepEqual(after, { hp: 7, atk: 6 + EXPEDITIONS.ivGain, def: 6, spd: 6, luk: 8 });
  const from = own.indexOf(T.updateTitle);
  const rows = STAT_KEYS.filter((k) => after[k] !== 6).flatMap((k) => [CARD_TEXT.statLabels[k], "6", "→", String(after[k]), `+${after[k] - 6}`]);
  assert.deepEqual(own.slice(from + 1, own.indexOf(T.updateNote)).filter(Boolean), rows);
});

test("「ステータスを見る」は通常のボタンで、そのカードの仲間のステータスが開く", () => {
  for (const at of [0, 1]) {
    const { flow, root, draw, cards } = open("stock");
    assert.equal(cards.length, 2);
    const button = only(cards[at]);
    assert.equal(button.textContent, T.seeAlly);
    assert.ok(kinds(button).includes("btn-normal") && !kinds(button).includes("btn-decide"));
    assert.ok(button.getAttribute("aria-label").includes(stock[at].name));
    button.click();
    assert.deepEqual(flow.view().panel, { kind: "details", id: stock[at].id });
    const [details, ...rest] = draw();
    assert.equal(rest.length, 0);
    assert.ok(details.textContent.replaceAll("\u200b", "").includes(stock[at].name));
    assert.ok(root.querySelectorAll().some((b) => b.textContent === TEXT.sheetFarewell));
  }
});

test("名前は語の切れ目で 2 行に分け、広いほうの行の幅で文字の大きさを決める", () => {
  assert.equal(phrases("いにしえのホウゲキカラクリ"), "いにしえの\u200bホウゲキカラクリ");
  assert.equal(twoLineWidth("いにしえのホウゲキカラクリ"), 8);
  assert.equal(twoLineWidth("モコリ"), 3);
});
