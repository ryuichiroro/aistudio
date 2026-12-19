// バランスの計測（scripts/）: 同じシードなら同じ記録、手で書いた部分を残す差し替え。
import { test } from "node:test";
import assert from "node:assert/strict";
import { measureRun } from "../scripts/measure.js";
import { MARKS, replaceAuto, table } from "../scripts/balance-report.js";
import { compareRuns, compareTable } from "../scripts/balance-compare.js";

test("計測: 同じシードと遊び方なら同じ記録で、階・拾った数・使った数のつじつまが合う", () => {
  const a = measureRun(3, "careful");
  assert.deepEqual(a, measureRun(3, "careful"));
  assert.equal(a.floors.length, a.floor);
  assert.deepEqual(a.floors.map((f) => f.floor), a.floors.map((_, i) => i + 1));
  for (const [id, n] of Object.entries(a.used)) assert.ok(n <= (a.picked[id] ?? 0), `${id}: 拾った数より多く使っている`);
  assert.equal(a.result === "dead", a.cause !== null);
});

test("報告: 印の間だけを差し替え、手で書いた部分は残す。印がなければ末尾に足す", () => {
  const first = replaceAuto("# 題\n\n手で書いた文\n", "古い表");
  assert.ok(first.startsWith("# 題\n\n手で書いた文\n"));
  const second = replaceAuto(`${first}\nあとがき\n`, "新しい表");
  assert.ok(second.includes("手で書いた文") && second.includes("あとがき") && second.includes("新しい表"));
  assert.ok(!second.includes("古い表"));
  assert.equal(second.split(MARKS.start).length, 2);
});

test("報告: 表は見出し・区切り・行の順", () => {
  assert.equal(table(["a", "b"], [["x", 1]]), "| a | b |\n| --- | --- |\n| x | 1 |");
});

test("計測: ログを省いても、勝ち負け・倒れた階・ターン数などの記録は完全に同じ", () => {
  for (const seed of [4, 2]) assert.deepEqual(measureRun(seed, "careful", true), measureRun(seed, "careful", false), `シード ${seed}`);
});

test("比較: 同じ記録どうしなら差 0。はっきり変わった項目だけ「差がある」になる", () => {
  const base = measureRun(4, "careful");
  /** @param {number} seed @param {boolean} won @returns {typeof base} */
  const run = (seed, won) => ({ ...base, seed, turns: 1000 + seed, floor: won ? 5 : 1, result: won ? "cleared" : "dead", cause: won ? null : base.cause });
  const before = Array.from({ length: 100 }, (_, i) => run(i + 1, i % 5 === 0)); // クリア率 20%
  const same = compareRuns(before, before);
  assert.deepEqual([same.pairs, same.same], [100, 100]);
  assert.ok(same.changes.every((c) => Number.isNaN(c.diff) || (c.diff === 0 && c.verdict === "差があるとは言えない")));
  const clear = (/** @type {typeof before} */ after) => compareRuns(before, after).changes[0];
  const much = clear(before.map((r) => run(r.seed, r.seed % 2 === 1)));
  assert.deepEqual([Math.round(much.before), Math.round(much.after), much.verdict], [20, 50, "差がある"]);
  const little = clear(before.map((r) => run(r.seed, (r.seed - 1) % 5 === 0 || r.seed === 2)));
  assert.equal(little.verdict, "差があるとは言えない");
  assert.ok(little.low < 0 && little.high > little.diff);
});

test("比較: 両方にあるシードだけを組にし、足りなければエラー", () => {
  const r = measureRun(4, "careful");
  const runs = [1, 2, 3].map((seed) => ({ ...r, seed }));
  assert.equal(compareRuns(runs, runs.slice(1)).pairs, 2);
  assert.throws(() => compareRuns(runs, runs.slice(2)), /足りません/);
  assert.match(compareTable(compareRuns(runs, runs)), /同じシード 3 組/);
});
