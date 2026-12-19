import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { computeFov } from "@kit/fov";
import * as reference from "./reference.js";

/**
 * 図から見通し判定を作る。# 見通せない、それ以外は見通せる、@ は視点。範囲外は見通せない。
 * @param {string[]} rows
 */
function fromAscii(rows) {
  let origin = { x: 0, y: 0 };
  rows.forEach((row, y) => { const x = row.indexOf("@"); if (x >= 0) origin = { x, y }; });
  /** @param {{ x: number, y: number }} p */
  const isTransparent = (p) => p.y >= 0 && p.y < rows.length && p.x >= 0 && p.x < rows[0].length && rows[p.y][p.x] !== "#";
  return { origin, isTransparent };
}

/** @param {{ x: number, y: number }[]} cells */
const keys = (cells) => new Set(cells.map((p) => `${p.x},${p.y}`));

test("壁の裏は見えず、壁そのものは見える", () => {
  const { origin, isTransparent } = fromAscii([
    ".........",
    "..@.#....",
    ".........",
  ]);
  const seen = keys(computeFov(origin, 10, isTransparent));
  assert.ok(seen.has("4,1"), "壁は見える");
  assert.ok(!seen.has("5,1"), "壁のすぐ裏は見えない");
  assert.ok(!seen.has("6,1"));
  assert.ok(seen.has("3,1"));
});

test("仕切り壁の向こうの部屋は見えない", () => {
  const { origin, isTransparent } = fromAscii([
    "#########",
    "#...#...#",
    "#.@.#...#",
    "#...#...#",
    "#########",
  ]);
  const seen = keys(computeFov(origin, 20, isTransparent));
  for (let y = 1; y <= 3; y++) {
    for (let x = 1; x <= 3; x++) assert.ok(seen.has(`${x},${y}`), `自分の部屋 ${x},${y}`);
    for (let x = 5; x <= 7; x++) assert.ok(!seen.has(`${x},${y}`), `隣の部屋 ${x},${y}`);
  }
});

test("開けた場所では半径内がすべて見え、半径の外は見えない", () => {
  const rows = Array.from({ length: 21 }, (_, y) => (y === 10 ? ".........." + "@" + ".........." : ".".repeat(21)));
  const { origin, isTransparent } = fromAscii(rows);
  const cells = computeFov(origin, 5, isTransparent);
  const seen = keys(cells);
  assert.equal(seen.size, cells.length, "重複なし");
  for (let dy = -7; dy <= 7; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      const inside = dx * dx + dy * dy <= 25;
      assert.equal(seen.has(`${10 + dx},${10 + dy}`), inside, `${dx},${dy}`);
    }
  }
});

test("半径 0 は自分のマスだけ、半径 1 は周囲 8 マスまで", () => {
  const { origin, isTransparent } = fromAscii(["...", ".@.", "..."]);
  assert.deepEqual(computeFov(origin, 0, isTransparent), [{ x: 1, y: 1 }]);
  assert.equal(computeFov(origin, 1.5, isTransparent).length, 9);
});

test("柱の陰になるマスは見えない", () => {
  const { origin, isTransparent } = fromAscii([
    "@......",
    ".......",
    "..#....",
    ".......",
    ".......",
  ]);
  const seen = keys(computeFov(origin, 10, isTransparent));
  assert.ok(seen.has("2,2"));
  assert.ok(!seen.has("3,3"), "柱の真後ろ（対角）");
  assert.ok(!seen.has("4,4"));
});

test("不正な半径は RangeError", () => {
  const { origin, isTransparent } = fromAscii(["@"]);
  assert.throws(() => computeFov(origin, -1, isTransparent), RangeError);
  assert.throws(() => computeFov(origin, Infinity, isTransparent), RangeError);
});

test("速くする前の実装（reference.js）と、並び順まで完全に同じ", () => {
  const rng = createRng(11);
  for (let n = 0; n < 500; n++) {
    const size = rng.int(3, 30);
    const open = Array.from({ length: size * size }, () => !rng.chance(0.25));
    const see = (/** @type {{x:number,y:number}} */ p) => p.x >= 0 && p.y >= 0 && p.x < size && p.y < size && open[p.y * size + p.x];
    const origin = { x: rng.int(0, size - 1), y: rng.int(0, size - 1) };
    const radius = rng.float() * 20;
    assert.deepEqual(computeFov(origin, radius, see), reference.computeFov(origin, radius, see));
  }
});
