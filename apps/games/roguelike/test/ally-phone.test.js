// スマホの仲間欄（GD 226 章）: 作戦のボタンとカードの押し分け、「順番」の出し方、危険と状態異常の印。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { ALLY_ORDER_ID, ALLY_ORDER_TEXT } from "../src/data/achievements.js";
import { GUIDE_PAGES } from "../src/data/guide.js";
import { PHONE_ALLY } from "../src/data/panel.js";
import { achievementRows } from "../src/ui/achievements.js";
import { createPhoneAllies } from "../src/ui/ally-phone.js";
import { fromAscii } from "./helpers.js";

/** 押したことが親へ伝わる、最小の要素 */
class El {
  constructor() {
    this.style = /** @type {Record<string, any>} */ ({ setProperty() {} });
    this.dataset = /** @type {Record<string, string>} */ ({});
    this.attributes = /** @type {Record<string, string>} */ ({});
    this.children = /** @type {El[]} */ ([]);
    this.parent = /** @type {El | null} */ (null);
    this.handlers = /** @type {Record<string, ((e: any) => void)[]>} */ ({});
    this.own = "";
  }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(""); }
  set textContent(text) { this.own = text; this.children = []; }
  /** @param {(El | string)[]} items */
  append(...items) { for (const item of items) { const el = typeof item === "string" ? Object.assign(new El(), { own: item }) : item; el.parent = this; this.children.push(el); } }
  /** @param {(El | string)[]} items */
  replaceChildren(...items) { this.children = []; this.own = ""; this.append(...items); }
  /** @param {string} name @param {string} value */
  setAttribute(name, value) { this.attributes[name] = value; }
  /** @param {string} name */
  getAttribute(name) { return this.attributes[name] ?? null; }
  /** @param {string} type @param {(e: any) => void} handler */
  addEventListener(type, handler) { (this.handlers[type] ??= []).push(handler); }
  /** @returns {El[]} */
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll() { return this.all().filter((el) => el instanceof ButtonEl); } // 使うのは "button" だけ
  querySelector() { return this.querySelectorAll()[0] ?? null; }
  contains() { return false; }
  focus() {}
  getContext() { return { fillRect() {}, drawImage() {} }; }
  click() {
    let stopped = false;
    const event = { stopPropagation: () => { stopped = true; } };
    for (let el = /** @type {El | null} */ (this); el && !stopped; el = el.parent) for (const handler of el.handlers.click ?? []) handler(event);
  }
}
class ButtonEl extends El {}

const g = /** @type {any} */ (globalThis);
const saved = { document: g.document, matchMedia: g.matchMedia, HTMLButtonElement: g.HTMLButtonElement };
beforeEach(() => {
  g.document = { createElement: (/** @type {string} */ tag) => (tag === "button" ? new ButtonEl() : new El()), createTextNode: (/** @type {string} */ text) => text, activeElement: null };
  g.matchMedia = () => ({ matches: true });
  g.HTMLButtonElement = ButtonEl;
});
afterEach(() => { Object.assign(g, saved); });

/** @param {import("../src/core/ally-order.js").AllyOrderStatus} [order] */
function setup(order = "locked") {
  const state = fromAscii(["#######", "#@MUK.#", "#######"]);
  const calls = /** @type {any[]} */ ([]);
  const party = createPhoneAllies((id) => calls.push(["sheet", id]), (id) => calls.push(["tactic", id]), (id, target) => calls.push(["order", id, target]), /** @type {any} */ ({ attach() {} }));
  const root = /** @type {El} */ (/** @type {unknown} */ (party.element));
  const update = (/** @type {typeof state} */ s, o = order) => party.update(s, false, o);
  update(state);
  return {
    state, calls, root, update,
    card: (/** @type {number} */ id) => /** @type {El} */ (root.all().find((el) => el.dataset.allyId === String(id))),
    orders: () => root.all().filter((el) => el.dataset.allyOrder !== undefined),
  };
}

test("作戦のボタンを押すと、その仲間の作戦だけが変わり、ステータスは開かない", () => {
  const { state, calls, card } = setup();
  const buttons = card(state.allies[1].id).querySelectorAll();
  assert.equal(buttons.length, 1, "カードのボタンは作戦だけ");
  assert.ok(parseInt(buttons[0].style.minHeight, 10) >= 44);
  buttons[0].click();
  assert.deepEqual(calls, [["tactic", state.allies[1].id]]);
});

test("カードのほかの所（名前・余白）を押すと、その仲間のステータスが開く", () => {
  const { state, calls, card } = setup();
  const el = card(state.allies[2].id);
  /** @type {El} */ (el.all().find((c) => c.dataset.name !== undefined)).click();
  el.click();
  assert.deepEqual(calls, [["sheet", state.allies[2].id], ["sheet", state.allies[2].id]]);
});

test("解放前は「順番」が出ず、解放後は 1 つだけ出て、選んだ 2 体を入れ替える", () => {
  const before = setup("locked");
  assert.equal(before.orders().length, 0);
  assert.ok(!before.root.textContent.includes(ALLY_ORDER_TEXT.button));
  const { state, calls, root, orders, update } = setup("ready");
  assert.equal(orders().length, 1);
  orders()[0].click();
  const options = root.all().filter((el) => el.dataset.orderFor === "party" && el.dataset.allyOrder === undefined);
  assert.equal(options.length, 3, "3 体なら 3 通り");
  options[2].click();
  assert.deepEqual(calls, [["order", state.allies[1].id, state.allies[2].id]]);
  update({ ...state, allies: [] });
  assert.equal(orders().length, 0, "仲間がいなければ出さない");
});

test("順番を変えられないときは、押すと理由が出る", () => {
  const { root, orders } = setup("enemy");
  assert.equal(orders().length, 1);
  orders()[0].click();
  const reason = root.all().find((el) => el.attributes.role === "status");
  assert.equal(reason?.textContent, ALLY_ORDER_TEXT.enemy);
  assert.equal(reason?.style.display, "flex");
});

test("危険と状態異常の印は、該当する仲間のカードにだけ出る。倒れた仲間のカードは消える", () => {
  const { state, root, card, update } = setup();
  const [a, b, c] = state.allies;
  update({ ...state, allies: [{ ...a, warned: true }, { ...b, ail: { ...b.ail, poison: 5, bind: 3 } }, c] });
  const marks = (/** @type {number} */ id) => card(id).all().flatMap((el) => el.dataset.mark ?? el.dataset.effect ?? []).sort();
  assert.deepEqual([a, b, c].map((x) => marks(x.id)), [["danger"], ["bind", "poison"], []]);
  update({ ...state, allies: [c, a] });
  assert.deepEqual(root.all().flatMap((el) => el.dataset.allyId ?? []), [String(c.id), String(a.id)]);
});

test("カードは 1 体でも 3 列のまま。名前の文字は 11px 以上", () => {
  const { state, root, update } = setup();
  const columns = () => root.all().find((el) => el.style.gridTemplateColumns)?.style.gridTemplateColumns;
  const three = columns();
  update({ ...state, allies: state.allies.slice(0, 1) });
  assert.equal(three, "repeat(3, minmax(0, 1fr))");
  assert.equal(columns(), three);
  assert.ok(parseInt(PHONE_ALLY.fontSize, 10) >= 11 && PHONE_ALLY.tapHeight >= 44);
});

test("順番の解放条件は、実績画面と遊び方で読める", () => {
  const row = achievementRows([]).find((r) => r.id === ALLY_ORDER_ID);
  assert.ok(row && !row.done);
  assert.match(row.unlocks ?? "", /仲間の順番/);
  assert.ok(GUIDE_PAGES.flatMap((p) => p.items).some(([, text]) => text.includes(row.name) && text.includes(row.condition)));
});
