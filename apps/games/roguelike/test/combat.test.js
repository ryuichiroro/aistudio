import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { rollDamage, rollAttack } from "../src/core/combat.js";

test("ダメージは max(1, round((攻 × 1.3 − 防) × 0.875〜1.125)) の範囲", () => {
  /** @type {[number, number][]} */
  const cases = [[5, 3], [7, 5], [13, 2], [20, 9], [4, 7], [1, 50]];
  for (const [atk, def] of cases) {
    const raw = atk * 1.3 - def;
    const lo = Math.max(1, Math.round(raw * 0.875));
    const hi = Math.max(1, Math.round(raw * 1.125));
    const rng = createRng(atk * 100 + def);
    const seen = new Set();
    for (let i = 0; i < 3000; i++) {
      const d = rollDamage(rng, atk, def);
      assert.ok(Number.isInteger(d) && d >= lo && d <= hi, `攻${atk} 防${def}: ${d} が ${lo}〜${hi} の外`);
      seen.add(d);
    }
    assert.ok(seen.has(lo) || lo === hi, `攻${atk} 防${def}: 下限 ${lo} が出ない`);
  }
});

test("防御が高くてもダメージは最低 1", () => {
  const rng = createRng(5);
  for (let i = 0; i < 500; i++) assert.equal(rollDamage(rng, 1, 99), 1);
});

test("命中率は約 95%、外れたらダメージ 0", () => {
  const rng = createRng(77);
  const n = 20000;
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const r = rollAttack(rng, 10, 3);
    if (r.hit) { hits++; assert.ok(r.damage >= 1); } else assert.equal(r.damage, 0);
  }
  assert.ok(Math.abs(hits / n - 0.95) < 0.01, `命中 ${hits / n}`);
});
