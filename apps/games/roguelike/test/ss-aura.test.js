// SS ランクのオーラ（GD 191 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { auraOf } from "../src/core/stats.js";
import { RANKS } from "../src/data/rules.js";
import { ssEmbers } from "../src/ui/ss-aura.js";

test("専用のオーラは SS のときだけ付く", () => {
  assert.deepEqual(RANKS.filter((r) => auraOf(r.rank)).map((r) => r.rank), ["SS"]);
  assert.equal(auraOf(null), null);
});

test("火の粉は通常だけ。軽量・OFF・動きを減らすでは出ない", () => {
  const count = (/** @type {import("../src/ui/ss-aura.js").Quality} */ quality, reduced = false) => {
    let n = 0;
    for (let t = 0; t < 8000; t += 100) n += ssEmbers(3, t, quality, reduced).length;
    return n;
  };
  assert.ok(count("normal") > 0);
  assert.deepEqual([count("light"), count("off"), count("normal", true)], [0, 0, 0]);
});
