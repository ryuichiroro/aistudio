// スマホの仲間欄（GD 226 章）: 作戦のボタンとカードの押し分け、危険と状態異常の印。「順番」は ally-order.test.js。
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { ALLY_ORDER_ID } from "../src/data/achievements.js";
import { GUIDE_PAGES, guideText } from "../src/data/guide.js";
import { PHONE_ALLY } from "../src/data/panel.js";
import { achievementRows } from "../src/ui/achievements.js";
import { createPhoneAllies } from "../src/ui/ally-phone.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

function setup() {
  const state = fromAscii(["#######", "#@MUK.#", "#######"]);
  const calls = /** @type {any[]} */ ([]);
  const party = createPhoneAllies((id) => calls.push(["sheet", id]), (id) => calls.push(["tactic", id]), { toggle() {}, press() {} }, /** @type {any} */ ({ attach() {} }));
  const root = /** @type {El} */ (/** @type {unknown} */ (party.element));
  const update = (/** @type {typeof state} */ s) => party.update(s, false, { status: "locked", picked: null, returned: false });
  update(state);
  return {
    state, calls, root, update,
    card: (/** @type {number} */ id) => /** @type {El} */ (root.all().find((el) => el.dataset.allyId === String(id))),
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

test("順番の解放条件は、遊び方の「仲間」に実績の名前と一緒に出る。実績画面では、達成するまでごほうびを見せない", () => {
  const row = achievementRows([]).find((r) => r.id === ALLY_ORDER_ID);
  assert.ok(row && !row.done && !("unlocks" in row));
  assert.equal(row.name, "隊列の指揮者");
  assert.ok(GUIDE_PAGES.filter((p) => p.title === "仲間").flatMap((p) => p.items).map(guideText).some((text) => text.includes(row.name) && text.includes(row.condition)));
});
