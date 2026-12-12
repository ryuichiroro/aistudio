// バランスの計測（scripts/）: 同じシードなら同じ記録、手で書いた部分を残す差し替え。
import { test } from "node:test";
import assert from "node:assert/strict";
import { measureRun } from "../scripts/measure.js";
import { MARKS, replaceAuto, table } from "../scripts/balance-report.js";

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
