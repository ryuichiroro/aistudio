// 壁の角をはさんだ斜め隣を押したときの、2 歩の回り込み（GD 17.2）
import assert from "node:assert/strict";
import { test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { stepBlock } from "../src/core/walk.js";
import { WALK_REASON } from "../src/data/first-steps.js";
import { createClicks } from "../src/input/clicks.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/** 全部見たことのある図 @param {string[]} rows */
function field(rows) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.seen = s.seen.map(() => 1);
  s.monsters.forEach((m) => { m.sleep = 999; });
  return s;
}

/** 5×5 の真ん中に主人公。walls のマスを壁にする @param {Point[]} walls */
function around(walls) {
  const rows = ["#####", "#...#", "#.@.#", "#...#", "#####"].map((r) => [...r]);
  for (const w of walls) rows[w.y][w.x] = "#";
  return field(rows.map((r) => r.join("")));
}

/** cell を 1 回押し、自動移動が終わるまで時計を進める @param {import("node:test").TestContext} t @param {GameState} state @param {Point} cell @param {boolean} [tap] 指で押すか */
function press(t, state, cell, tap = false) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const out = { inputs: /** @type {string[]} */ ([]), menus: 0, said: /** @type {(string | null)[]} */ ([]) };
  const menu = { isOpen: () => false, close() {}, open() { out.menus++; } };
  const clicks = createClicks({
    state: () => state, canAct: () => true, aiming: () => false, chooseItem() {}, face() {}, notice: (text) => { out.said.push(text); },
    dispatch: (a) => { state = reduce(state, a); }, input: (i) => { out.inputs.push(i.type === "move" ? `move:${i.dir}` : i.type); },
    screen: /** @type {any} */ ({ menu, popup: menu }),
  });
  clicks.board(cell, 0, 0, tap ? { x: cell.x + 0.5, y: cell.y + 0.5 } : null);
  for (let i = 0; i < 20 && clicks.walking(); i++) t.mock.timers.runAll();
  assert.equal(clicks.walking(), false);
  t.mock.timers.reset();
  return { ...out, state, at: [state.player.x, state.player.y], reason: out.said.at(-1) };
}

const DIAGONALS = /** @type {const} */ ([["ne", 3, 1], ["se", 3, 3], ["sw", 1, 3], ["nw", 1, 1]]);

test("4 つの斜めのどれでも、障害物が縦側でも横側でも、2 ターンで着く。タップでも同じ", (t) => {
  for (const [dir, x, y] of DIAGONALS) for (const wall of [{ x: 2, y }, { x, y: 2 }]) for (const tap of [false, true]) {
    const r = press(t, around([wall]), { x, y }, tap);
    assert.deepEqual([r.at, r.state.turn, r.reason, r.inputs], [[x, y], 2, null, []], `${dir} 壁 ${wall.x},${wall.y} タップ ${tap}`);
  }
});

test("1 歩目で敵が見えたら、そこで止まる", (t) => {
  const s = field(["#######", "#@#####", "#....m#", "#######"]);
  s.map.rooms = [{ x: 1, y: 2, w: 5, h: 1 }]; // 1 歩目で部屋に入り、中の敵が見える
  s.seen[2 * 7 + 4] = s.seen[2 * 7 + 5] = 0; // 奥はまだ見ていない
  const r = press(t, s, { x: 2, y: 2 });
  assert.deepEqual([r.at, r.state.turn, r.reason], [[1, 2], 1, WALK_REASON.enemy]);
});

test("仲間がいる側を通るときは、入れ替わって着く", (t) => {
  const r = press(t, field(["#####", "#@#.#", "#M..#", "#...#", "#####"]), { x: 2, y: 2 });
  assert.deepEqual([r.at, r.state.turn], [[2, 2], 2]);
});

test("2 歩の道がなければ、遠回りせず、ターンも進まず、理由が出る。隠れた敵がいることは知らせない", (t) => {
  const goal = { x: 3, y: 3 };
  const closed = press(t, around([{ x: 3, y: 2 }, { x: 2, y: 3 }]), goal);
  assert.deepEqual([closed.at, closed.state.turn, closed.reason, closed.inputs], [[2, 2], 0, WALK_REASON.corner, []], "両側とも壁");
  const foe = () => field(["######", "#....#", "#.@#.#", "#.m..#", "#....#", "######"]);
  const seen = press(t, foe(), goal);
  assert.deepEqual([seen.at, seen.state.turn, seen.reason], [[2, 2], 0, WALK_REASON.foe]);
  for (const at of [{ x: 2, y: 3 }, goal]) {
    const s = foe();
    Object.assign(s.monsters[0], at, { disguised: true });
    const r = press(t, s, goal);
    assert.deepEqual([r.at, r.state.turn, r.reason], [[2, 2], 0, WALK_REASON.corner], `隠れた敵 ${at.x},${at.y}`);
  }
  const unseen = around([{ x: 3, y: 2 }]);
  unseen.seen[3 * 5 + 2] = 0;
  assert.equal(press(t, unseen, goal).reason, WALK_REASON.corner, "通り道をまだ見ていない");
});

test("角をはさまない隣の 1 歩・敵のマスのメニュー・まだ見ていないマス・キーの斜めは、今までと同じ", (t) => {
  for (const [dir, x, y] of [...DIAGONALS, /** @type {const} */ (["e", 3, 2]), /** @type {const} */ (["n", 2, 1])]) {
    const r = press(t, around([]), { x, y });
    assert.deepEqual([r.inputs, r.state.turn], [[`move:${dir}`], 0]);
  }
  const foe = press(t, field(["#####", "#@#.#", "#.m.#", "#...#", "#####"]), { x: 2, y: 2 });
  assert.deepEqual([foe.menus, foe.state.turn], [1, 0]);
  const s = around([{ x: 3, y: 2 }]);
  assert.equal(reduce(s, { type: "move", dir: "se" }), s, "キーの斜めは動かない");
  assert.equal(stepBlock(s, "se"), "corner");
  s.seen[3 * 5 + 3] = 0;
  assert.deepEqual(press(t, s, { x: 3, y: 3 }).inputs, ["move:se"]);
});
