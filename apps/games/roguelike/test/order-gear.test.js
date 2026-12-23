// 仲間欄（PC）と出発前の「順番」、装備欄の「外す」（GD 228 章）。スマホの「順番」は ally-phone.test.js。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { ALLY_ORDER_ID, ALLY_ORDER_TEXT } from "../src/data/achievements.js";
import { createAllyCards } from "../src/ui/allies.js";
import { createExpeditionPanel } from "../src/ui/expeditions.js";
import { createGearList } from "../src/ui/gear-list.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);
const el = (/** @type {unknown} */ e) => /** @type {El} */ (e);
const tooltip = /** @type {any} */ ({ attach() {} });

test("PC の「順番」は見出しに 1 つだけ。解放前は出ず、選んだ 2 体を入れ替え、描き直してもフォーカスが戻る", () => {
  const state = fromAscii(["#######", "#@MUK.#", "#######"]);
  const calls = /** @type {any[]} */ ([]);
  const party = createAllyCards(() => {}, () => {}, (id, target) => calls.push([id, target]), tooltip);
  const root = el(party.element);
  const orders = () => root.all().filter((e) => e.dataset.allyOrder !== undefined);
  party.update(state, false, true, "locked");
  assert.equal(orders().length, 0);
  assert.ok(!root.textContent.includes(ALLY_ORDER_TEXT.button));
  party.update(state, false, true, "ready");
  assert.equal(orders().length, 1);
  orders()[0].click();
  const [a, b, c] = state.allies;
  const option = /** @type {El} */ (root.all().find((e) => e.textContent === ALLY_ORDER_TEXT.swapPair(1, "モコリ", 3, "カラトゲ") && e.dataset.orderFor));
  option.click();
  assert.deepEqual(calls, [[a.id, c.id]]);
  party.update({ ...state, allies: [c, b, a] }, false, true, "ready");
  assert.equal(orders().length, 1);
  assert.equal(/** @type {any} */ (globalThis).document.activeElement, orders()[0]);
});

test("出発前の「順番」も 1 つだけで、解放前は出ない", () => {
  const stock = ["mokori", "karatoge"].map((species, id) => {
    const { hp: _, ...rest } = fromAscii(["####", species === "mokori" ? "#@M#" : "#@K#", "####"]).allies[0];
    return { ...rest, id: id + 1 };
  });
  const calls = /** @type {any[]} */ ([]);
  const flow = /** @type {any} */ ({ view: () => ({ panel: { kind: "departure" }, data: { stock, clears: [], nextId: 3 }, party: stock.map((entry) => ({ entry })), slots: 2, stockLevel: 1, dungeons: [], canManage: true, notice: "" }),
    close() {}, depart() {}, pickDeparture() {}, reorderDeparture: (/** @type {number} */ id, /** @type {number} */ target) => calls.push([id, target]) });
  const panel = createExpeditionPanel(flow, tooltip, /** @type {any} */ (() => {}), () => {}, () => {});
  const root = el(panel.element);
  const orders = () => root.all().filter((e) => e.dataset.allyOrder !== undefined);
  const show = (/** @type {string[]} */ achieved) => panel.update(fromAscii(["###", "#@#", "###"]), /** @type {any} */ ({ dex: {}, highScores: [], achieved, perksOff: [], titles: [] }));
  show([]);
  assert.equal(orders().length, 0);
  show([ALLY_ORDER_ID]);
  assert.equal(orders().length, 1);
  assert.ok(parseInt(orders()[0].style.minHeight, 10) >= 44);
  orders()[0].click();
  /** @type {El} */ (root.all().find((e) => e.dataset.orderFor && e !== orders()[0])).click();
  assert.deepEqual(calls, [[1, 2]]);
});

for (const across of [false, true]) test(`装備欄の行を押しても外れず「外す」が目立ち、「外す」で外れる（${across ? "横" : "縦"}に並べる）`, () => {
  const calls = /** @type {string[]} */ ([]);
  const root = new El();
  root.append(...[createGearList({ weapon: "greatsword", armor: null, accessory: "nushicore" }, (slot) => calls.push(slot), across)].flat().map(el));
  const [weapon, accessory] = root.querySelectorAll();
  assert.match(weapon.style.minHeight, /^calc\(44 \* var\(--px/, "画面を縮めても 44px を保つ");
  /** @type {El} */ (accessory.parent).children[0].click();
  /** @type {El} */ (weapon.parent).children[0].click();
  assert.deepEqual([calls, weapon.dataset.emphasis, accessory.dataset.emphasis], [[], "true", "false"]);
  weapon.click();
  assert.deepEqual(calls, ["weapon"]);
});
