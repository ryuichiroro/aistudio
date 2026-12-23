// 持ち物と敵のメニュー、能力ポイントの欄（GD 240 章）。
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ALLOT_TEXT } from "../src/data/allot.js";
import { TEXT } from "../src/data/view.js";
import { createMonsterMenu } from "../src/ui/menu.js";
import { createAllotPanel } from "../src/ui/allot-panel.js";
import { cellNames, foeNotes } from "../src/ui/cell-names.js";
import { placeMenu } from "../src/ui/menu-place.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

beforeEach(installDom);
afterEach(removeDom);

/** @typedef {import("../src/ui/menu-place.js").Rect} Rect */
/** @param {Rect} a @param {Rect} b */
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
/** @param {Rect} a @param {Rect} b */
const within = (a, b) => a.left >= b.left && a.top >= b.top && a.left + a.width <= b.left + b.width && a.top + a.height <= b.top + b.height;

test("敵のメニューを開いている間だけ、その敵の名前の札が出ない", () => {
  const s = fromAscii(["######", "#@mk.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  const [foe, other] = s.monsters;
  let hidden = 0;
  const nop = () => {};
  const menu = createMonsterMenu({ onAttack: nop, onApproach: nop, onSkill: nop, onPreview: nop, onSelect: nop, space: () => null }, /** @type {any} */ ({ hide: () => { hidden++; }, attach: nop }));
  const tag = (/** @type {typeof foe} */ m) => cellNames(s, m, menu.target());
  const before = tag(foe);
  assert.equal(before.length, 1);
  menu.open(s, foe, 0, 0);
  assert.ok(hidden > 0, "出ていた札も消す");
  assert.deepEqual(tag(foe), []);
  assert.equal(tag(other).length, 1, "ほかの敵の札は出る");
  menu.close();
  assert.deepEqual(tag(foe), before);
});

test("名前の札に出ることは、敵のメニューでも見られる", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  const [m] = s.monsters;
  assert.deepEqual(foeNotes(s, m), []);
  m.armor = 2;
  m.ail.poison = 4;
  s.items.push({ x: m.x, y: m.y, kind: "herb" });
  const notes = foeNotes(s, m).join("\n");
  for (const name of cellNames(s, m)) assert.ok(notes.includes(name.trim()), name);
});

test("持ち物のメニューは、どのマスから開いても範囲に収まる。PC では持ち物と仲間の欄に、スマホでは押したマスに重ならない", () => {
  for (const [w, h, side] of [[1280, 720, 320], [1011, 568, 320]]) {
    const board = { left: 6, top: 47, width: w - side - 18, height: h - 53 };
    const panel = { left: w - side - 6, top: 0, width: side, height: h };
    for (const size of [{ width: 160, height: 130 }, { width: 210, height: 170 }]) for (let i = 0; i < 12; i++) {
      const slot = { left: panel.left + (i % 2) * 161, top: h - 400 + Math.floor(i / 2) * 36, width: 159, height: 34 };
      const p = { ...placeMenu(size, { area: board, keep: [slot] }), ...size };
      assert.ok(within(p, board) && !hits(p, panel), JSON.stringify({ w, i, p }));
      assert.ok(p.left + p.width >= board.left + board.width - 4, "右の欄のとなり");
    }
  }
  const phone = { left: 0, top: 0, width: 390, height: 844 };
  for (const size of [{ width: 160, height: 180 }, { width: 200, height: 230 }]) for (let i = 0; i < 12; i++) {
    const slot = { left: 6 + (i % 2) * 190, top: 640 + Math.min(3, Math.floor(i / 2)) * 48, width: 188, height: 46 };
    const p = { ...placeMenu(size, { area: phone, keep: [slot] }), ...size };
    assert.ok(within(p, phone) && !hits(p, slot), JSON.stringify({ i, p }));
  }
});

test("持ち物のメニューの文言に、かっこ書きの説明を入れない", () => {
  for (const label of [TEXT.itemUse, TEXT.itemEquip, TEXT.itemThrow, TEXT.itemDrop]) assert.doesNotMatch(label, /（/);
  assert.match(TEXT.itemEquipTip, /だれ/);
});

test("能力ポイントを振る前とあとで、値と残りの数が正しい。行の並びは変わらない", () => {
  const s = fromAscii(["###", "#@#", "###"]);
  s.player.level = 5;
  const show = (/** @type {import("../src/core/allot.js").Allot} */ plan) => {
    const el = /** @type {El} */ (/** @type {any} */ (createAllotPanel(s, plan, () => {})));
    const rows = el.all().filter((e) => e.dataset.stat);
    return { title: el.children[0].textContent, rows: Object.fromEntries(rows.map((r) => [r.dataset.stat, r.children.map((c) => c.textContent)])) };
  };
  const [before, after] = [show({}), show({ atk: 1, hp: 2 })];
  assert.equal(before.title, ALLOT_TEXT.title(4));
  assert.equal(after.title, ALLOT_TEXT.title(1));
  const [atk, hp] = [Number(before.rows.atk[3]), Number(before.rows.hp[3])];
  assert.deepEqual(after.rows.atk.slice(1, 6), [String(atk), "→", String(atk + 1), "−", ALLOT_TEXT.used(1)]);
  assert.deepEqual(after.rows.hp.slice(1, 6), [String(hp), "→", String(hp + 10), "−", ALLOT_TEXT.used(2)]);
  assert.deepEqual(after.rows.def, before.rows.def);
  for (const rows of [before.rows, after.rows]) for (const cells of Object.values(rows)) assert.equal(cells.length, 7);
});
