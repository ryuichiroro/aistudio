import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { distanceField, findPath } from "@kit/pathfinding";
import * as reference from "./reference.js";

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

test("distanceField: 8 方向の歩数、壁の向こうは回り道、届かないマスと limit を超えるマスは -1", () => {
  const rows = ["....", ".##.", "...#", "##.#"];
  const open = (/** @type {{ x: number, y: number }} */ p) => rows[p.y][p.x] !== "#";
  const field = distanceField({ x: 0, y: 0 }, { width: 4, height: 4, canPass: (_, to) => open(to) });
  assert.equal(field[0], 0);
  assert.equal(field[1 * 4 + 0], 1);
  assert.equal(field[2 * 4 + 1], 2);
  assert.equal(field[3 * 4 + 2], 3);
  assert.equal(field[1 * 4 + 1], -1, "壁");
  assert.equal(field[3 * 4 + 3], -1, "壁");
  const near = distanceField({ x: 0, y: 0 }, { width: 4, height: 4, canPass: (_, to) => open(to), limit: 2 });
  assert.equal(near[3 * 4 + 2], -1, "limit を超える");
  assert.equal(near[2 * 4 + 1], 2);
  assert.ok(distanceField({ x: 9, y: 0 }, { width: 4, height: 4, canPass: () => true }).every((d) => d === -1));
});

test("straight: 歩数は同じまま、斜めのいちばん少ない道を選ぶ（まっすぐ行けるなら、ふくらまない）", () => {
  const open = (/** @type {any} */ _, /** @type {{ x: number, y: number }} */ to) => to.x >= 0 && to.y >= 0 && to.x < 20 && to.y < 12;
  const start = { x: 2, y: 6 };
  for (const goal of [{ x: 17, y: 6 }, { x: 14, y: 2 }, { x: 5, y: 11 }, { x: 2, y: 0 }]) {
    const path = findPath(start, goal, { canPass: open, straight: true }) ?? [];
    assert.equal(path.length, findPath(start, goal, { canPass: open })?.length);
    const diagonals = path.filter((p, i) => { const q = path[i - 1] ?? start; return p.x !== q.x && p.y !== q.y; }).length;
    assert.equal(diagonals, Math.min(Math.abs(goal.x - start.x), Math.abs(goal.y - start.y)));
  }
  const wall = (/** @type {any} */ a, /** @type {{ x: number, y: number }} */ to) => open(a, to) && !(to.x === 8 && to.y > 1);
  assert.equal(findPath(start, { x: 14, y: 6 }, { canPass: wall, straight: true })?.length, findPath(start, { x: 14, y: 6 }, { canPass: wall })?.length, "壁を回っても最短");
});

test("速くする前の実装（reference.js）と、同点の道の選び方まで完全に同じ", () => {
  const rng = createRng(7);
  let blocked = 0;
  for (let n = 0; n < 1500; n++) {
    const width = rng.int(4, 40);
    const height = rng.int(4, 30);
    const density = rng.int(0, 50) / 100;
    const open = Array.from({ length: width * height }, () => !rng.chance(density));
    const ok = (/** @type {number} */ x, /** @type {number} */ y) => x >= 0 && y >= 0 && x < width && y < height && open[y * width + x];
    const corner = rng.chance(0.5);
    /** @param {{x:number,y:number}} from @param {{x:number,y:number}} to */
    const canPass = (from, to) => ok(to.x, to.y) && (!corner || (ok(from.x, to.y) && ok(to.x, from.y)));
    const at = () => ({ x: rng.int(0, width - 1), y: rng.int(0, height - 1) });
    const [start, goal] = [at(), at()];
    const options = { canPass, straight: rng.chance(0.5), maxNodes: rng.chance(0.3) ? rng.int(1, 200) : undefined };
    const path = reference.findPath(start, goal, options);
    if (path === null) blocked += 1;
    assert.deepEqual(findPath(start, goal, options), path, `${n} 回目`);
    const limit = rng.chance(0.5) ? rng.int(1, 20) : undefined;
    assert.deepEqual(distanceField(start, { width, height, canPass, limit }), reference.distanceField(start, { width, height, canPass, limit }));
  }
  assert.ok(blocked > 100, "届かない場合も確かめている");
});

test("遠くの goal でも旧実装と同じ（作業用の配列を広げる）", () => {
  const canPass = (/** @type {unknown} */ _, /** @type {{x:number,y:number}} */ to) => to.y >= 0 && to.y < 3 && to.x >= 0;
  const [start, goal] = [{ x: 0, y: 0 }, { x: 700, y: 1 }];
  assert.deepEqual(findPath(start, goal, { canPass }), reference.findPath(start, goal, { canPass }));
});

test("distanceField の until: 見つけた歩数までは全部そろい、その先は調べない", () => {
  const all = { width: 9, height: 1, canPass: () => true };
  assert.deepEqual(distanceField({ x: 4, y: 0 }, { ...all, until: (p) => p.x === 6 }), [-1, -1, 2, 1, 0, 1, 2, -1, -1]);
});

test("canPass の中から別の findPath を呼んでも、両方の結果が基準と同じ", () => {
  const rng = createRng(11);
  for (let n = 0; n < 60; n++) {
    const size = rng.int(6, 16);
    const open = Array.from({ length: size * size }, () => !rng.chance(0.25));
    /** @param {unknown} _ @param {{x:number,y:number}} to */
    const canPass = (_, to) => to.x >= 0 && to.y >= 0 && to.x < size && to.y < size && open[to.y * size + to.x];
    const at = () => ({ x: rng.int(0, size - 1), y: rng.int(0, size - 1) });
    const [start, goal, start2, goal2] = [at(), at(), at(), at()];
    const inner = reference.findPath(start2, goal2, { canPass });
    const path = findPath(start, goal, {
      canPass: (from, to) => {
        const before = [from.x, from.y, to.x, to.y];
        assert.deepEqual(findPath(start2, goal2, { canPass }), inner, `${n} 回目の内側`);
        assert.deepEqual([from.x, from.y, to.x, to.y], before, "外側の座標は変わらない");
        return canPass(from, to);
      },
    });
    assert.deepEqual(path, reference.findPath(start, goal, { canPass }), `${n} 回目の外側`);
  }
});

test("返した道の座標を書き換えても、次の結果は変わらない", () => {
  const canPass = (/** @type {unknown} */ _, /** @type {{x:number,y:number}} */ to) => to.y >= 0 && to.y < 5 && to.x !== 3 || to.y === 4;
  const [start, goal] = [{ x: 0, y: 0 }, { x: 7, y: 1 }];
  const expected = reference.findPath(start, goal, { canPass });
  const path = findPath(start, goal, { canPass }) ?? [];
  assert.deepEqual(path, expected);
  for (const p of path) { p.x = -99; p.y = 99; }
  assert.deepEqual(findPath(start, goal, { canPass }), expected);
});
