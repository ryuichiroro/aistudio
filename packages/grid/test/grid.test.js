import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DIRECTIONS, isDir, delta, isDiagonal, step, equals, chebyshev, inBounds, toIndex, fromIndex, neighbors8,
} from "@kit/grid";

test("8 方向はすべて異なる単位移動で、斜めは 4 つ", () => {
  assert.equal(DIRECTIONS.length, 8);
  const keys = new Set(DIRECTIONS.map((d) => `${delta(d).x},${delta(d).y}`));
  assert.equal(keys.size, 8);
  assert.ok(!keys.has("0,0"));
  assert.deepEqual(DIRECTIONS.filter(isDiagonal), ["ne", "se", "sw", "nw"]);
  assert.deepEqual(delta("n"), { x: 0, y: -1 });
});

test("isDir は方向名だけを受け付ける", () => {
  for (const d of DIRECTIONS) assert.ok(isDir(d));
  for (const v of ["N", "", "toString", 1, null, undefined]) assert.equal(isDir(v), false);
});

test("step は新しい座標を返し、元を変えない", () => {
  const p = { x: 3, y: 4 };
  assert.deepEqual(step(p, "se"), { x: 4, y: 5 });
  assert.deepEqual(step(p, "w", 3), { x: 0, y: 4 });
  assert.deepEqual(p, { x: 3, y: 4 });
  assert.ok(equals(step(step(p, "n"), "s"), p));
});

test("チェビシェフ距離", () => {
  assert.equal(chebyshev({ x: 0, y: 0 }, { x: 0, y: 0 }), 0);
  assert.equal(chebyshev({ x: 0, y: 0 }, { x: 3, y: 3 }), 3);
  assert.equal(chebyshev({ x: 1, y: 2 }, { x: -4, y: 4 }), 5);
});

test("範囲内判定は端を含み、外と小数を除く", () => {
  assert.ok(inBounds({ x: 0, y: 0 }, 5, 3));
  assert.ok(inBounds({ x: 4, y: 2 }, 5, 3));
  assert.equal(inBounds({ x: 5, y: 0 }, 5, 3), false);
  assert.equal(inBounds({ x: 0, y: 3 }, 5, 3), false);
  assert.equal(inBounds({ x: -1, y: 0 }, 5, 3), false);
  assert.equal(inBounds({ x: 1.5, y: 0 }, 5, 3), false);
});

test("添字と座標の往復、隣接 8 マス", () => {
  for (let i = 0; i < 15; i++) assert.equal(toIndex(fromIndex(i, 5), 5), i);
  assert.equal(toIndex({ x: 2, y: 1 }, 5), 7);
  const ns = neighbors8({ x: 0, y: 0 });
  assert.equal(ns.length, 8);
  assert.ok(ns.every((n) => chebyshev(n, { x: 0, y: 0 }) === 1));
});
