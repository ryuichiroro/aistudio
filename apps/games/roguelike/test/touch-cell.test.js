// 指で歩けない所を押したときの、近くの歩けるマスへの選び直し（GD 17.2）
import assert from "node:assert/strict";
import { test } from "node:test";
import { reduce } from "../src/core/reduce.js";
import { WALK_REASON } from "../src/data/first-steps.js";
import { createClicks } from "../src/input/clicks.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("@kit/grid").Point} Point */

/**
 * 横の通路（y = 1）で盤面を 1 回押した結果。
 * @param {Point} at 押した位置（マス単位の小数）
 * @param {{ row?: string, mouse?: boolean, aiming?: boolean, confirming?: boolean, unseen?: Point[] }} [options]
 */
function press(at, { row = "#@.....#", mouse = false, aiming = false, confirming = false, unseen = [] } = {}) {
  const wall = "#".repeat(row.length);
  let state = fromAscii([wall, row, wall], { rooms: [{ x: 1, y: 1, w: row.length - 2, h: 1 }] });
  state.seen = state.seen.map(() => 1);
  for (const p of unseen) state.seen[p.y * row.length + p.x] = 0;
  for (const m of state.monsters) m.sleep = 999;
  const out = { inputs: /** @type {string[]} */ ([]), faced: /** @type {Point[]} */ ([]), menus: 0, said: /** @type {(string | null)[]} */ ([]) };
  const menu = { isOpen: () => false, close() {}, open() { out.menus++; } };
  const clicks = createClicks({
    state: () => state, canAct: () => true, aiming: () => aiming, confirming: () => confirming, chooseItem() {},
    face: (cell) => { out.faced.push(cell); }, notice: (t) => { out.said.push(t); },
    dispatch: (a) => { state = reduce(state, a); }, input: (i) => { out.inputs.push(i.type === "move" ? `move:${i.dir}` : i.type); },
    screen: /** @type {any} */ ({ menu, popup: menu }),
  });
  clicks.board({ x: Math.floor(at.x), y: Math.floor(at.y) }, 0, 0, mouse ? null : at);
  const walking = clicks.walking();
  clicks.stop();
  return { ...out, x: state.player.x, walking };
}

test("通路の横の壁は、通路から半マス以内なら通路へ進み、遠ければ進まない。向きも選び直したマスで決まる", () => {
  for (const y of [0.9, 0.51, 2.1, 2.49]) {
    const r = press({ x: 4.5, y });
    assert.deepEqual([r.walking, r.x, r.faced], [true, 2, [{ x: 4, y: 1 }]], `y ${y}`);
  }
  for (const y of [0.49, 0.1, 2.51]) {
    const r = press({ x: 4.5, y });
    assert.deepEqual([r.walking, r.x, r.said.at(-1)], [false, 1, WALK_REASON.wall], `y ${y}`);
  }
  assert.deepEqual(press({ x: 2.5, y: 0.8 }).inputs, ["move:e"], "隣のマスなら 1 歩");
});

test("主人公のすぐ横の壁を押しても、自分のメニューは開かず、ターンの進む別のマスへも行かない", () => {
  for (const at of [{ x: 1.5, y: 0.9 }, { x: 1.5, y: 2.1 }, { x: 0.9, y: 1.5 }, { x: 0.9, y: 0.9 }]) {
    const r = press(at);
    const plain = press(at, { mouse: true });
    assert.equal(r.menus, 0);
    assert.deepEqual(r, plain);
  }
  assert.equal(press({ x: 1.5, y: 1.5 }).menus, 1, "自分を押せば開く");
});

test("近くに見えている敵・マウス・向きの選択中・範囲の確認中は、今までと同じ", () => {
  const at = { x: 4.5, y: 0.9 };
  const same = (/** @type {Point} */ p, /** @type {Parameters<typeof press>[1]} */ o) => assert.deepEqual(press(p, o), press(p, { ...o, mouse: true }));
  assert.equal(press(at, { mouse: true }).walking, false);
  same(at, { row: "#@..m..#" });
  same({ x: 3.8, y: 0.9 }, { row: "#@..m..#" });
  assert.equal(press({ x: 3.2, y: 0.9 }, { row: "#@...m.#" }).walking, true, "半マスより遠い敵は関係ない");
  same(at, { aiming: true });
  assert.deepEqual(press(at, { aiming: true }).inputs, ["move:ne"]);
  same(at, { confirming: true });
  for (const row of ["#@..m..#", "#@.....#"]) same({ x: 4.5, y: 1.5 }, { row });
});

test("見つけていないマスには選び直さない。見つけていない床と壁は、押した結果で区別できない", () => {
  const r = press({ x: 4.5, y: 0.9 }, { unseen: [{ x: 4, y: 1 }] });
  assert.deepEqual([r.walking, r.faced], [false, [{ x: 4, y: 0 }]]);
  const hidden = { unseen: [{ x: 5, y: 1 }] };
  const [floor, wall] = [press({ x: 5.2, y: 1.5 }, hidden), press({ x: 5.2, y: 1.5 }, { ...hidden, row: "#@...###" })];
  assert.deepEqual(floor, wall);
  assert.equal(floor.walking, true, "手前の見つけてある床へ");
});
