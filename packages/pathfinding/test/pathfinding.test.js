import { test } from "node:test";
import assert from "node:assert/strict";
import { findPath } from "@kit/pathfinding";

/**
 * 図から start / goal / canPass を作る。# 壁、S 開始、G 目標。斜めは角を挟む 2 マスが両方通れるときだけ。
 * @param {string[]} rows
 */
function fromAscii(rows) {
  let start = { x: 0, y: 0 };
  let goal = { x: 0, y: 0 };
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === "S") start = { x, y };
    if (c === "G") goal = { x, y };
  }));
  /** @param {number} x @param {number} y */
  const open = (x, y) => y >= 0 && y < rows.length && x >= 0 && x < rows[0].length && rows[y][x] !== "#";
  /** @param {{x:number,y:number}} from @param {{x:number,y:number}} to */
  const canPass = (from, to) => open(to.x, to.y) && open(to.x, from.y) && open(from.x, to.y);
  return { start, goal, canPass, open };
}

/**
 * 経路が 1 歩ずつ canPass を満たして goal に着くか。
 * @param {ReturnType<typeof fromAscii>} m
 * @param {{x:number,y:number}[]} path
 */
function assertValid(m, path) {
  let prev = m.start;
  for (const p of path) {
    assert.ok(Math.max(Math.abs(p.x - prev.x), Math.abs(p.y - prev.y)) === 1, "1 歩ずつ");
    assert.ok(m.canPass(prev, p), `通れないマス ${p.x},${p.y}`);
    prev = p;
  }
  assert.deepEqual(prev, m.goal);
}

test("開けた場所では斜めを使った最短経路", () => {
  const m = fromAscii([
    "S.....",
    "......",
    "......",
    "...G..",
  ]);
  const path = /** @type {any[]} */ (findPath(m.start, m.goal, m));
  assertValid(m, path);
  assert.equal(path.length, 3);
});

test("障害物を回り込む", () => {
  const m = fromAscii([
    "..#....",
    "S.#..G.",
    "..#....",
    ".......",
  ]);
  const path = /** @type {any[]} */ (findPath(m.start, m.goal, m));
  assertValid(m, path);
  assert.ok(path.every((p) => m.open(p.x, p.y)));
  assert.equal(path.length, 6);
});

test("角抜けを禁止する canPass に従う", () => {
  const m = fromAscii([
    "S#",
    "#G",
  ]);
  assert.equal(findPath(m.start, m.goal, m), null);
  const free = findPath(m.start, m.goal, { canPass: (_f, t) => m.open(t.x, t.y) });
  assert.deepEqual(free, [{ x: 1, y: 1 }]);
});

test("到達不能なら null、開始と目標が同じなら []", () => {
  const m = fromAscii([
    "S.#...",
    "..#.G.",
    "..#...",
  ]);
  assert.equal(findPath(m.start, m.goal, m), null);
  assert.deepEqual(findPath(m.start, m.start, m), []);
});

test("maxNodes を超えたら null（無限に広い場所でも止まる）", () => {
  const path = findPath({ x: 0, y: 0 }, { x: 1000, y: 1000 }, { canPass: () => false });
  assert.equal(path, null);
  const far = findPath({ x: 0, y: 0 }, { x: 500, y: 3 }, { canPass: (_f, t) => t.y !== 1 || t.x > 400, maxNodes: 50 });
  assert.equal(far, null);
});

test("同じ入力からは同じ経路", () => {
  const m = fromAscii([
    "S......",
    ".#.#.#.",
    ".......",
    ".#.#.#.",
    "......G",
  ]);
  const a = findPath(m.start, m.goal, m);
  assert.deepEqual(a, findPath(m.start, m.goal, m));
  assertValid(m, /** @type {any[]} */ (a));
});
