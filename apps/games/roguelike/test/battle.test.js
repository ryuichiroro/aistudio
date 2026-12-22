import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { SPAWN } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

const OPEN_ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 5 }] };

test("モンスターへ移動すると攻撃し、HP が 0 で倒れていなくなる", () => {
  let state = fromAscii(["#####", "#@m.#", "#####"], { ivs: 0 });
  const startHp = state.monsters[0].hp;
  let attacked = false;
  for (let i = 0; i < 40 && state.monsters.length > 0; i++) {
    state = reduce(state, { type: "move", dir: "e" });
    if (state.monsters[0]?.hp < startHp) attacked = true;
    state = { ...state, player: { ...state.player, hp: 99 } };
  }
  assert.ok(attacked);
  assert.equal(state.monsters.length, 0);
  assert.equal(state.kills, 1);
  assert.deepEqual({ x: state.player.x, y: state.player.y }, { x: 1, y: 1 }, "攻撃では動かない");
  assert.ok(state.log.some((l) => l.includes("モコリを倒した")));
});

test("見えているが角で攻撃できないときは回り込んで隣から攻撃する", () => {
  let state = fromAscii([
    "######",
    "#.@#.#",
    "#..m.#",
    "#....#",
    "######",
  ], { rooms: [{ x: 1, y: 1, w: 4, h: 3 }] });
  state = reduce(state, { type: "wait" });
  const m = state.monsters[0];
  assert.deepEqual({ x: m.x, y: m.y }, { x: 2, y: 2 }, "角を避けて真下へ回る");
  const hpBefore = state.player.hp;
  let hit = false;
  for (let i = 0; i < 5 && !hit; i++) {
    state = reduce(state, { type: "wait" });
    hit = state.player.hp < hpBefore;
  }
  assert.ok(hit, "隣接したら攻撃してくる");
  assert.ok(state.log.some((l) => l.includes("モコリの攻撃")));
});

test("最後に見た位置へ障害物を回り込んで近づく", () => {
  let state = fromAscii([
    "#########",
    "#.......#",
    "#...#...#",
    "#.@.#.m.#",
    "#...#...#",
    "#.......#",
    "#########",
  ], OPEN_ROOM);
  state = { ...state, monsters: [{ ...state.monsters[0], goal: { x: 2, y: 3 } }] };
  const dist = () => Math.max(Math.abs(state.monsters[0].x - state.player.x), Math.abs(state.monsters[0].y - state.player.y));
  for (let i = 0; i < 6 && dist() > 1; i++) {
    const prev = dist();
    state = reduce(state, { type: "wait" });
    const m = state.monsters[0];
    assert.equal(state.map.tiles[m.y * state.map.width + m.x], TILE.floor, "壁には入らない");
    assert.ok(dist() <= prev, "離れない");
  }
  assert.equal(dist(), 1);
});

test("見えていないモンスターは徘徊する（部屋の間を動く）", () => {
  let state = fromAscii([
    "###########",
    "#...###...#",
    "#.@.....m.#",
    "#...###...#",
    "###########",
  ], { rooms: [{ x: 1, y: 1, w: 3, h: 3 }, { x: 7, y: 1, w: 3, h: 3 }] });
  const start = { ...state.monsters[0] };
  let moved = false;
  for (let i = 0; i < 10; i++) {
    state = reduce(state, { type: "wait" });
    const m = state.monsters[0];
    if (m.x !== start.x || m.y !== start.y) moved = true;
  }
  assert.ok(moved);
});

test("素早さがプレイヤーの 1.5 倍以上の敵は 2 回行動する", () => {
  // ヒバチ Lv1 個体値 0 の素早さ 8 ≥ プレイヤー 7 × 1.5 = 10.5 ではない → 個体値 15・Lv3 で 8+1+6=15
  const make = (/** @type {number} */ ivs, /** @type {number} */ level) =>
    fromAscii(["##########", "#@......h#", "##########"], { rooms: [{ x: 1, y: 1, w: 8, h: 1 }], ivs, level });
  const slow = reduce(make(0, 1), { type: "wait" });
  const fast = reduce(make(15, 3), { type: "wait" });
  assert.equal(slow.monsters[0].x, 7);
  assert.equal(fast.monsters[0].x, 6);
});

test("HP が 0 でゲームオーバー。移動は無視され、restart で最初から", () => {
  let state = fromAscii(["#####", "#@m.#", "#####"], { level: 5 });
  state = { ...state, player: { ...state.player, hp: 1 } };
  for (let i = 0; i < 20 && state.status === "playing"; i++) {
    state = { ...reduce(state, { type: "wait" }) };
  }
  assert.equal(state.status, "dead");
  assert.equal(state.player.hp, 0);
  assert.ok(state.log.at(-1)?.includes("力尽きた"));
  assert.equal(reduce(state, { type: "move", dir: "e" }), state);
  assert.equal(reduce(state, { type: "wait" }), state);
  const restarted = reduce(state, { type: "restart", seed: 99 });
  assert.deepEqual(restarted, createGame(99));
  assert.equal(restarted.status, "playing");
  assert.equal(reduce(createGame(5), { type: "restart", seed: 1 }).seed, 5, "遊んでいる間の restart は無視");
});

test("冒険の開始時は敵 SPAWN.initial 体と中ボス 1 体。敵はプレイヤーから見えない場所に出る", () => {
  for (const seed of [1, 2, 3, 42, 777]) {
    const state = createGame(seed);
    const normal = state.monsters.filter((m) => m.home === null);
    assert.equal(normal.length, SPAWN.initial, `seed ${seed}`);
    assert.equal(state.monsters.length - normal.length, 1, "中ボス");
    assert.equal(new Set(state.monsters.map((m) => `${m.x},${m.y}`)).size, state.monsters.length);
    for (const m of normal) assert.ok(m.level >= 1 && m.level <= 2);
  }
});

/**
 * シードから決まる入力列（テスト用）。
 * @param {number} n
 * @returns {Action[]}
 */
function inputs(n) {
  const dirs = /** @type {const} */ (["n", "ne", "e", "se", "s", "sw", "w", "nw"]);
  return Array.from({ length: n }, (_, i) => (i % 9 === 8 ? { type: "wait" } : { type: "move", dir: dirs[(i * 5 + (i >> 3)) % 8] }));
}

test("同じシード + 同じ入力列で同じ結果、入力 state は変わらない", () => {
  for (const seed of [3, 1234, 99999]) {
    const run = () => inputs(300).reduce(reduce, settle(createGame(seed)));
    const a = run();
    assert.deepEqual(a, run());
    assert.ok(a.turn > 0);
  }
  const start = createGame(8);
  const before = JSON.stringify(start);
  inputs(100).reduce(reduce, start);
  assert.equal(JSON.stringify(start), before);
});

test("遊んだあとの state も JSON 往復で同値で、続きも同じになる", () => {
  /** @type {GameState} */
  let state = createGame(2024);
  for (const action of inputs(200)) state = reduce(state, action);
  const copy = JSON.parse(JSON.stringify(state));
  assert.deepEqual(copy, state);
  const more = inputs(50);
  assert.deepEqual(more.reduce(reduce, copy), more.reduce(reduce, state));
});

test("40 ターンごとに敵が増え、上限 8 体を超えない", () => {
  let state = createGame(5);
  state = { ...state, player: { ...state.player, hp: 99999 } };
  let max = 0;
  for (let i = 0; i < 600; i++) {
    state = reduce(state, { type: "wait" });
    max = Math.max(max, state.monsters.length);
    assert.ok(state.monsters.length <= SPAWN.max);
  }
  assert.ok(max > SPAWN.initial, "追加で出現する");
});
