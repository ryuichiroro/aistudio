import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleIndices, canSee, revealFrom } from "../src/core/vision.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

// 2 つの部屋（x1〜3 と x7〜9）を、y2 の通路でつなぐ
const ROWS = [
  "###########",
  "#...###...#",
  "#.@.....m.#",
  "#...###...#",
  "###########",
];
const ROOMS = [{ x: 1, y: 1, w: 3, h: 3 }, { x: 7, y: 1, w: 3, h: 3 }];

/** @param {number} x @param {number} y */
const at = (x, y) => y * ROWS[0].length + x;

test("部屋の中では部屋全体と周りの壁が見え、壁の裏の部屋は見えない", () => {
  const { map, player } = fromAscii(ROWS, { rooms: ROOMS });
  const visible = new Set(visibleIndices(map, player));
  for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) assert.ok(visible.has(at(x, y)), `${x},${y}`);
  for (let y = 0; y <= 4; y++) for (let x = 6; x <= 10; x++) assert.ok(!visible.has(at(x, y)), `${x},${y} は見えない`);
  assert.ok(!visible.has(at(5, 1)), "壁の裏");
});

test("通路では周囲 1 マスだけ見える", () => {
  const { map } = fromAscii(ROWS, { rooms: ROOMS });
  const visible = new Set(visibleIndices(map, { x: 5, y: 2 }));
  assert.deepEqual([...visible].sort((a, b) => a - b), [at(4, 1), at(5, 1), at(6, 1), at(4, 2), at(5, 2), at(6, 2), at(4, 3), at(5, 3), at(6, 3)].sort((a, b) => a - b));
});

test("向こうの部屋の敵は見えず、同じ部屋に入ると見える", () => {
  const state = fromAscii(ROWS, { rooms: ROOMS });
  const enemy = state.monsters[0];
  assert.equal(canSee(state.map, state.player, enemy), false);
  assert.equal(canSee(state.map, { x: 7, y: 2 }, enemy), true);
});

test("一度見たマスは既知マップに残る", () => {
  const start = fromAscii(ROWS, { rooms: ROOMS });
  const seen = revealFrom(start.seen, start.map, start.player);
  assert.equal(seen[at(1, 1)], 1);
  assert.equal(seen[at(9, 1)], 0);
  assert.equal(revealFrom(seen, start.map, start.player), seen, "増えなければ同じ配列");
  let state = { ...start, seen, monsters: [] };
  for (let i = 0; i < 2; i++) state = reduce(state, { type: "move", dir: "e" });
  assert.equal(state.seen[at(1, 1)], 1, "部屋を出ても残る");
  assert.equal(state.seen[at(5, 1)], 1, "通路の周りが増える");
});
