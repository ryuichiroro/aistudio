// アイテムの追加出現（GD 72 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame } from "../src/core/reduce.js";
import { restockItems } from "../src/core/restock.js";
import { partyView, roomAt } from "../src/core/vision.js";
import { layoutFor } from "../src/data/dungeon.js";
import { RESTOCK } from "../src/data/rules.js";

/** @param {number} seed @param {number} turn @param {number} [left] 床に残っている数 */
function tick(seed, turn, left = 0) {
  const s = createGame(seed);
  s.items = s.items.slice(0, left);
  s.turn = turn;
  s.log = [];
  restockItems(s, createRng(seed));
  return s;
}

test("interval ターンごとに、決めた確率で 1 つ増えてログに出る。ほかのターンには出ない", () => {
  const n = 300;
  const added = Array.from({ length: n }, (_, i) => tick(i + 1, RESTOCK.interval * 3)).filter((s) => s.items.length > 0);
  assert.ok(Math.abs(added.length / n - RESTOCK.chance) < 0.1, String(added.length / n));
  for (const s of added) assert.deepEqual([s.items.length, s.log.length], [1, 1]);
  for (let i = 1; i < 40; i++) assert.equal(tick(i, RESTOCK.interval + 1).items.length, 0);
});

test("見えているマス・中ボスの部屋には出さない", () => {
  for (let seed = 1; seed < 200; seed++) {
    const s = tick(seed, RESTOCK.interval);
    const [it] = s.items;
    if (!it) continue;
    assert.ok(!partyView(s).includes(it.y * s.map.width + it.x), `見えている ${seed}`);
    for (const { home } of s.monsters) {
      const r = home && roomAt(s.map, home);
      if (r) assert.ok(it.x < r.x || it.x >= r.x + r.w || it.y < r.y || it.y >= r.y + r.h, `中ボスの部屋 ${seed}`);
    }
  }
});

test("床のアイテムが多いときは増えない", () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = createGame(seed);
    s.turn = RESTOCK.interval;
    while (s.items.length < layoutFor(1).itemsMax) s.items.push({ ...s.items[0] });
    const before = s.items.length;
    restockItems(s, createRng(seed));
    assert.equal(s.items.length, before);
  }
});
