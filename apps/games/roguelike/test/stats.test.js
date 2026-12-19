import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { statValue, computeStats, playerStats, rollIvs, rollShiny, rankOf, ivTotal } from "../src/core/stats.js";
import { createMonster } from "../src/core/monster.js";
import { speciesById } from "../src/data/monsters.js";
import { GROWTH_RATE, IV_RANGE, PLAYER, SHINY, STAT_KEYS } from "../src/data/rules.js";

test("能力値の式: 基礎 + floor(成長率 × (L−1)) + floor(個体値 × (L+5) / 28)", () => {
  assert.equal(statValue(12, 3.0, 0, 1), 12);
  assert.equal(statValue(12, 3.0, 15, 1), 15, "Lv1 の個体値補正は最大 +3");
  assert.equal(statValue(12, 3.0, 15, 15), 12 + 42 + 10, "Lv15 の個体値補正は最大 +10");
  assert.equal(statValue(5, 0.5, 8, 2), 5 + 0 + 2, "端数は切り捨て");
  assert.equal(statValue(9, 1.4, 7, 4), 9 + 4 + 2);
  assert.deepEqual(computeStats(speciesById("tsunousa"), { hp: 0, atk: 15, def: 0, spd: 0, luk: 0 }, 3), { hp: 13, atk: 12, def: 3, spd: 7, luk: 6 });
  const b = PLAYER.base; // Lv1 の個体値 8 の補正は floor(8 × 6 / 28) = 1
  assert.deepEqual(playerStats(1), { hp: b.hp + 1, atk: b.atk + 1, def: b.def + 1, spd: b.spd + 1, luk: b.luk + 1 }, "プレイヤーは個体値 8 固定");
});

test("防御の伸びは、主人公も種族も成長率の 1.1 倍。ほかの能力と Lv 1 は変わらない（GD 141 章）", () => {
  assert.deepEqual(GROWTH_RATE, { hp: 1, atk: 1, def: 1.1, spd: 1, luk: 1 });
  const zero = { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 };
  for (const kind of [PLAYER, speciesById("mokori"), speciesById("ooguro")]) {
    assert.deepEqual(computeStats(kind, zero, 1), { ...kind.base });
    const up = computeStats(kind, zero, 11);
    for (const k of STAT_KEYS) assert.equal(up[k], kind.base[k] + Math.floor(kind.growth[k] * 10 * (k === "def" ? 1.1 : 1) + 1e-6), k);
  }
});

test("ランクの境界値", () => {
  /** @param {number} total */
  const ivsOf = (total) => {
    const base = Math.floor(total / 5);
    const ivs = { hp: base, atk: base, def: base, spd: base, luk: base };
    ivs.hp += total - base * 5;
    return ivs;
  };
  /** @type {[number, string][]} */
  const cases = [[75, "SS"], [74, "S"], [62, "S"], [61, "A"], [51, "A"], [50, "B"], [38, "B"], [37, "C"], [24, "C"], [23, "D"], [0, "D"]];
  for (const [total, rank] of cases) {
    assert.equal(ivTotal(ivsOf(total)), total);
    assert.equal(rankOf(ivsOf(total)), rank, `合計 ${total}`);
  }
});

test("SS は個体値が 5 つとも最大のときだけ。どれか 1 つでも欠けたら S 以下（GD 178 章）", () => {
  const { max } = IV_RANGE;
  const full = { hp: max, atk: max, def: max, spd: max, luk: max };
  assert.equal(rankOf(full), "SS");
  for (const k of STAT_KEYS) {
    for (let v = IV_RANGE.min; v < max; v++) assert.notEqual(rankOf({ ...full, [k]: v }), "SS", `${k} が ${v}`);
    assert.equal(rankOf({ ...full, [k]: max - 1 }), "S", `${k} だけ 1 足りない`);
  }
});

test("個体値は各能力 0〜15 の整数で、同じシードなら同じ値", () => {
  const rng = createRng(7);
  const counts = new Array(16).fill(0);
  for (let i = 0; i < 5000; i++) {
    const ivs = rollIvs(rng, false);
    for (const k of STAT_KEYS) {
      assert.ok(Number.isInteger(ivs[k]) && ivs[k] >= IV_RANGE.min && ivs[k] <= IV_RANGE.max);
      counts[ivs[k]]++;
    }
  }
  assert.ok(counts.every((c) => c > 0), "0〜15 のどの値も出る");
  for (const seed of [1, 99, 123456]) {
    assert.deepEqual(rollIvs(createRng(seed), false), rollIvs(createRng(seed), false));
    const spec = { id: 1, species: "mokori", level: 2, x: 0, y: 0 };
    assert.deepEqual(createMonster(createRng(seed), spec), createMonster(createRng(seed), spec));
  }
});

test("色違いの個体値は各能力 8〜15（下限 8）", () => {
  const rng = createRng(11);
  let sawMin = false;
  for (let i = 0; i < 5000; i++) {
    const ivs = rollIvs(rng, true);
    for (const k of STAT_KEYS) {
      assert.ok(ivs[k] >= SHINY.ivMin && ivs[k] <= IV_RANGE.max, `${k}=${ivs[k]}`);
      if (ivs[k] === SHINY.ivMin) sawMin = true;
    }
  }
  assert.ok(sawMin);
  // 生成された個体でも、色違いなら下限 8 を守る
  const spec = { id: 1, species: "hibachi", level: 3, x: 0, y: 0 };
  const shinies = Array.from({ length: 20000 }, (_, i) => createMonster(createRng(i), spec)).filter((m) => m.shiny);
  assert.ok(shinies.length > 0);
  for (const m of shinies) for (const k of STAT_KEYS) assert.ok(m.ivs[k] >= SHINY.ivMin);
});

test("色違いの出現率は約 1/64", () => {
  const rng = createRng(2026);
  const n = 64000;
  let shiny = 0;
  for (let i = 0; i < n; i++) if (rollShiny(rng)) shiny++;
  // 期待値 1000、標準偏差 約 31。±15% に収まる
  assert.ok(shiny > 850 && shiny < 1150, `色違い ${shiny} / ${n}`);
});

test("ランクの出現率が仕様の目安どおり（S 約 1%, A 約 10%, B 約 40%, C 約 40%, D 約 9%）", () => {
  const rng = createRng(31337);
  const n = 40000;
  /** @type {Record<string, number>} */
  const counts = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  for (let i = 0; i < n; i++) counts[rankOf(rollIvs(rng, false))]++;
  // 一様な個体値 5 つの合計から求めた理論値と、許容幅
  /** @type {Record<string, [number, number]>} */
  const expected = { S: [0.0082, 0.004], A: [0.0989, 0.01], B: [0.3929, 0.015], C: [0.41, 0.015], D: [0.09, 0.01] };
  for (const [rank, [p, tol]] of Object.entries(expected)) {
    const rate = counts[rank] / n;
    assert.ok(Math.abs(rate - p) < tol, `${rank}: ${rate.toFixed(4)}（理論値 ${p}）`);
  }
});
