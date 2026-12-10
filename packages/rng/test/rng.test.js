import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";

/** @param {number} seed */
const seq = (seed, n = 20) => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.float());
};

test("同じシードで同じ乱数列、違うシードで違う列", () => {
  assert.deepEqual(seq(123), seq(123));
  assert.notDeepEqual(seq(123), seq(124));
});

test("状態を取得して復元すると続きが同じになる", () => {
  const a = createRng(7);
  for (let i = 0; i < 5; i++) a.float();
  const saved = a.getState();
  const rest = Array.from({ length: 10 }, () => a.int(0, 999));

  const b = createRng(saved);
  assert.deepEqual(Array.from({ length: 10 }, () => b.int(0, 999)), rest);

  const c = createRng(0);
  c.setState(saved);
  assert.deepEqual(Array.from({ length: 10 }, () => c.int(0, 999)), rest);
  assert.equal(typeof saved, "number");
});

test("float は [0,1)、int は両端を含む範囲", () => {
  const rng = createRng(99);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const f = rng.float();
    assert.ok(f >= 0 && f < 1);
    const n = rng.int(-2, 3);
    assert.ok(Number.isInteger(n) && n >= -2 && n <= 3);
    seen.add(n);
  }
  assert.equal(seen.size, 6);
  assert.equal(rng.int(5, 5), 5);
});

test("pick は要素から選び、空配列は例外", () => {
  const rng = createRng(1);
  const items = ["a", "b", "c"];
  for (let i = 0; i < 50; i++) assert.ok(items.includes(rng.pick(items)));
  assert.throws(() => rng.pick([]), RangeError);
});

test("shuffle は元を変えず、同じ要素を並べ替える", () => {
  const rng = createRng(5);
  const items = [1, 2, 3, 4, 5, 6, 7, 8];
  const out = rng.shuffle(items);
  assert.deepEqual(items, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([...out].sort((x, y) => x - y), items);
});

test("chance は 0 で常に false、1 で常に true、0.5 でおおむね半分", () => {
  const rng = createRng(3);
  let hits = 0;
  for (let i = 0; i < 1000; i++) {
    assert.equal(rng.chance(0), false);
    assert.equal(rng.chance(1), true);
    if (rng.chance(0.5)) hits++;
  }
  assert.ok(hits > 400 && hits < 600);
});
