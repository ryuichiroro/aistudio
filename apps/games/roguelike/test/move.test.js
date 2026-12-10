import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { canMove } from "../src/core/map.js";
import { TILE } from "../src/data/dungeon.js";

/**
 * 文字列の図からテスト用の state を作る。# 壁 . 床 @ プレイヤー
 * @param {string[]} rows
 */
function fromAscii(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const tiles = [];
  let player = { x: 0, y: 0 };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = rows[y][x];
      if (c === "@") player = { x, y };
      tiles.push(c === "#" ? TILE.wall : TILE.floor);
    }
  }
  return { seed: 1, rngState: 1, floor: 1, turn: 0, map: { width, height, tiles, rooms: [] }, player };
}

test("床へは 8 方向に動け、ターンが進み、元の state は変わらない", () => {
  const state = fromAscii([
    "#####",
    "#...#",
    "#.@.#",
    "#...#",
    "#####",
  ]);
  const before = JSON.stringify(state);
  /** @type {Record<string, {x:number,y:number}>} */
  const expected = {
    n: { x: 2, y: 1 }, ne: { x: 3, y: 1 }, e: { x: 3, y: 2 }, se: { x: 3, y: 3 },
    s: { x: 2, y: 3 }, sw: { x: 1, y: 3 }, w: { x: 1, y: 2 }, nw: { x: 1, y: 1 },
  };
  for (const [dir, pos] of Object.entries(expected)) {
    const next = reduce(state, { type: "move", dir: /** @type {any} */ (dir) });
    assert.deepEqual(next.player, pos, dir);
    assert.equal(next.turn, 1);
  }
  assert.equal(JSON.stringify(state), before);
});

test("壁へは動けず、同じ state が返る（ターンを消費しない）", () => {
  const state = fromAscii([
    "###",
    "#@#",
    "###",
  ]);
  for (const dir of ["n", "ne", "e", "se", "s", "sw", "w", "nw"]) {
    assert.equal(reduce(state, { type: "move", dir: /** @type {any} */ (dir) }), state);
  }
});

test("斜めは角を挟む 2 マスのどちらかが壁なら不可", () => {
  const state = fromAscii([
    "######",
    "#....#",
    "#.@#.#",
    "#.#..#",
    "######",
  ]);
  // 行き先はどれも床。北東: 東が壁、南西: 南が壁、南東: 両方壁 → 不可。北西: 両方床 → 可
  assert.equal(canMove(state.map, state.player, "ne"), false);
  assert.equal(canMove(state.map, state.player, "sw"), false);
  assert.equal(canMove(state.map, state.player, "se"), false);
  assert.equal(canMove(state.map, state.player, "nw"), true);
  assert.equal(reduce(state, { type: "move", dir: "ne" }), state);
});

test("マップの外へは出られない", () => {
  const state = fromAscii(["@."]);
  assert.equal(reduce(state, { type: "move", dir: "w" }), state);
  assert.equal(reduce(state, { type: "move", dir: "n" }), state);
  assert.deepEqual(reduce(state, { type: "move", dir: "e" }).player, { x: 1, y: 0 });
});

test("足踏みはターンだけ進み、不明な action は無視する", () => {
  const state = fromAscii(["@."]);
  const waited = reduce(state, { type: "wait" });
  assert.equal(waited.turn, 1);
  assert.deepEqual(waited.player, state.player);
  assert.equal(reduce(state, /** @type {any} */ ({ type: "jump" })), state);
  assert.equal(reduce(state, /** @type {any} */ ({ type: "move", dir: "up" })), state);
});

test("同じ state と同じ入力列からは同じ結果", () => {
  const start = fromAscii([
    "######",
    "#....#",
    "#.@..#",
    "#....#",
    "######",
  ]);
  /** @type {any[]} */
  const inputs = ["e", "se", "w", "nw", "n", "n", "sw"].map((dir) => ({ type: "move", dir }));
  const run = () => inputs.reduce(reduce, start);
  assert.deepEqual(run(), run());
});
