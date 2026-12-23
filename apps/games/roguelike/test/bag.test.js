// 重ねて持つ（GD 109 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce, createGame } from "../src/core/reduce.js";
import { addItem, bagTotal, canAdd, countAt, setSlot, stacks, takeOne, tidyBag } from "../src/core/bag.js";
import { canPickUp } from "../src/core/items.js";
import { isSavedGame } from "../src/core/save.js";
import { footOptions } from "../src/input/foot.js";
import { ITEMS, itemById } from "../src/data/items.js";
import { INVENTORY_MAX, STACK_MAX } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

const gear = ITEMS.filter((i) => i.effect === "equip").map((i) => i.id);
const goods = ITEMS.filter((i) => i.effect !== "equip").map((i) => i.id);
const BREAD = "bread";
const field = () => fromAscii(["#####", "#@..#", "#...#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 2 }] });

test("同じものは 1 枠に STACK_MAX 個まで重なり、超えたら次の枠。装備品は重ならない。取り出すと減り、なくなると枠が消える", () => {
  const bag = { inventory: /** @type {string[]} */ ([]), counts: /** @type {number[] | undefined} */ (undefined) };
  for (let i = 0; i < STACK_MAX + 1; i++) addItem(bag, BREAD);
  assert.deepEqual([bag.inventory, bag.counts], [[BREAD, BREAD], [STACK_MAX, 1]]);
  addItem(bag, gear[0]);
  addItem(bag, gear[0]);
  assert.equal(bag.inventory.length, 4);
  assert.equal(bagTotal(bag, BREAD), STACK_MAX + 1);
  assert.ok(!stacks(gear[0]) && goods.every(stacks));
  assert.equal(takeOne(bag, 0), BREAD);
  assert.equal(countAt(bag, 0), STACK_MAX - 1);
  takeOne(bag, 1);
  assert.deepEqual([bag.inventory, bag.counts], [[BREAD, gear[0], gear[0]], [STACK_MAX - 1, 1, 1]]);
});

test("枠が全部埋まっていても、同じものに余裕があれば拾える。なければ拾えず、確認は交換になる", () => {
  const full = [BREAD, ...gear.slice(0, INVENTORY_MAX - 1)];
  const s = { ...field(), inventory: full, items: [{ kind: BREAD, x: 2, y: 1 }] };
  const got = reduce(s, { type: "move", dir: "e" });
  assert.equal(countAt(got, 0), 2);
  assert.deepEqual([got.items, got.inventory.length], [[], INVENTORY_MAX]);
  assert.equal(s.counts, undefined, "前の state は変わらない");
  const max = { ...field(), inventory: full, counts: [STACK_MAX, ...gear.slice(0, INVENTORY_MAX - 1).map(() => 1)], items: [{ kind: BREAD, x: 1, y: 1 }] };
  assert.ok(!canAdd(max, BREAD) && !canPickUp(max));
  assert.equal(footOptions(max, { step: "menu", cursor: 0, asked: true })[0].next, "swap");
});

test("使うと 1 つ減る。置くと 1 つずつで、足元に同じものを重ねられる。違うものの上なら隣に置く。重なったものは持てる分だけ拾う", () => {
  let s = { ...field(), inventory: [BREAD, goods.find((k) => k !== BREAD) ?? ""], counts: [3, 1] };
  s.player.satiety = 10;
  s = /** @type {typeof s} */ (reduce(s, { type: "use", index: 0 }));
  assert.equal(countAt(s, 0), 2);
  s = /** @type {typeof s} */ (reduce(reduce(s, { type: "drop", index: 0 }), { type: "drop", index: 0 }));
  assert.deepEqual(s.items, [{ kind: BREAD, x: 1, y: 1, n: 2, own: true }]);
  assert.equal(s.inventory.length, 1);
  const other = s.inventory[0];
  s = /** @type {typeof s} */ (reduce(s, { type: "drop", index: 0 }));
  assert.deepEqual(s.items, [{ kind: BREAD, x: 1, y: 1, n: 2, own: true }, { kind: other, x: 2, y: 1, own: true }]);
  const nearly = { ...field(), inventory: [BREAD, ...gear.slice(0, INVENTORY_MAX - 1)], counts: [STACK_MAX - 1], items: [{ kind: BREAD, x: 1, y: 1, n: 3 }] };
  const after = reduce(nearly, { type: "pickup" });
  assert.equal(countAt(after, 0), STACK_MAX);
  assert.equal(after.items[0].n, 2);
});

test("交換は枠ごと。装備しても個数はずれない", () => {
  const s = { ...field(), inventory: [gear[0], BREAD], counts: [1, 4], items: [{ kind: gear[1], x: 1, y: 1 }] };
  const swapped = reduce(s, { type: "swap", give: { index: 1 } });
  assert.deepEqual([swapped.inventory, swapped.counts], [[gear[0], gear[1]], [1, 1]]);
  assert.deepEqual(swapped.items, [{ kind: BREAD, x: 1, y: 1, n: 4, own: true }]);
  const worn = reduce(s, { type: "equip", index: 0, target: "player" });
  assert.deepEqual([worn.inventory, worn.counts], [[BREAD], [4]]);
});

test("前の続きの、別々の枠の同じものは 1 つにまとまる。保存できる", () => {
  const s = { ...createGame(1), inventory: [BREAD, gear[0], BREAD, BREAD], counts: [] };
  const tidy = tidyBag(s);
  assert.deepEqual([tidy.inventory, tidy.counts], [[BREAD, gear[0]], [3, 1]]);
  assert.equal(tidyBag(tidy), tidy);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(tidy))));
  assert.ok(!isSavedGame({ ...tidy, counts: [0] }));
  const copy = { ...tidy, inventory: tidy.inventory.slice() };
  setSlot(copy, 2, itemById(BREAD).id, 2);
  assert.equal(countAt(copy, 2), 2);
});
