import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeFov } from "@kit/fov";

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

/**
 * golden.json は、2026-12-22 に書き直す前の computeFov の結果（ゲームのダンジョン 240 と、ばらばらに壁を置いたマップ 120）。
 * open と cells はビットの並び（行優先、base64）。cells は視点を中心にした (2r+1)² の範囲、calls は isTransparent を呼んだ回数。
 * @type {{ maps: { kind: string, seed: number, w: number, h: number, open: string, views: { x: number, y: number, radius: number, count: number, calls: number, cells: string }[] }[] }}
 */
const golden = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8"));

/** @param {Buffer} bits @param {number} i */
const bit = (bits, i) => ((bits[i >> 3] >> (i & 7)) & 1) === 1;

test("書き直す前の結果と、360 マップの全視点で見えるマスが完全に同じ。見通しを調べる回数も増えない", () => {
  assert.ok(new Set(golden.maps.map((m) => `${m.kind}${m.seed}`)).size >= 200);
  let calls = 0, before = 0;
  for (const { kind, seed, w, h, open, views } of golden.maps) {
    const map = Buffer.from(open, "base64");
    for (const view of views) {
      const got = computeFov(view, view.radius, (p) => {
        calls++;
        return p.x >= 0 && p.y >= 0 && p.x < w && p.y < h && bit(map, p.y * w + p.x);
      });
      const want = Buffer.from(view.cells, "base64"), r = Math.floor(view.radius), side = r * 2 + 1;
      const label = `${kind} ${seed} (${view.x},${view.y}) 半径 ${view.radius}`;
      assert.equal(got.length, view.count, label);
      assert.equal(keys(got).size, view.count, `重複なし ${label}`);
      assert.ok(got.every((p) => bit(want, (p.y - view.y + r) * side + p.x - view.x + r)), label);
      before += view.calls;
    }
  }
  assert.ok(calls <= before, `isTransparent の呼び出し ${before} → ${calls}`);
});
