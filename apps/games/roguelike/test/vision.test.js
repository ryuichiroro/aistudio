import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleIndices, canSee, heroSight, revealFrom, partyView } from "../src/core/vision.js";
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

test("歩いた通路では、知っている所の先まで見える。知らない所は見えず、部屋の中からは変わらない（GD 76 章）", () => {
  const s = fromAscii(ROWS, { rooms: ROOMS });
  const here = { ...s.player, x: 5, y: 2 };
  const none = { ...s, player: here, seen: s.seen.map(() => 0) };
  assert.deepEqual(partyView(none).sort((a, b) => a - b), visibleIndices(s.map, here).sort((a, b) => a - b));
  const left = { ...none, seen: revealFrom(none.seen, s.map, { x: 2, y: 2 }) };
  const view = new Set(partyView(left));
  assert.ok(view.has(at(2, 2)) && view.has(at(1, 1)), "歩いてきた部屋");
  assert.ok(!view.has(at(8, 2)), "まだ見ていない部屋");
  const inRoom = { ...left, player: { ...s.player, x: 2, y: 2 } };
  assert.deepEqual(partyView(inRoom), visibleIndices(s.map, inRoom.player));
});

test("曲がり角の先でも、歩いた通路の敵は見える", () => {
  const s = fromAscii(["######", "#@...#", "####.#", "####m#", "######"], { rooms: [] });
  const seen = s.map.tiles.map(() => 1);
  const i = 3 * 6 + 4;
  assert.ok(!partyView({ ...s, seen: seen.map(() => 0) }).includes(i));
  assert.ok(partyView({ ...s, seen }).includes(i));
});

for (const width of [2, 3]) for (const vertical of [false, true]) {
  test(`${vertical ? "縦" : "横"}の幅${width}通路は探索済みの奥行きまで両端が見え、未知の奥は暗い`, () => {
    const rows = ["##########", "#@.......#", ...(width === 3 ? ["#........#"] : []), "#....m...#", "##########"];
    const s = fromAscii(vertical ? [...rows[0]].map((_, x) => rows.map(r => r[x]).join("")) : rows);
    const index = (/** @type {number} */ d, /** @type {number} */ w) =>
      vertical ? d * s.map.width + w : w * s.map.width + d;
    for (let d = 1; d <= 5; d++) s.seen[index(d, 1)] = 1;
    const view = partyView(s);
    assert.ok(heroSight(s)(s.monsters[0]));
    const seen = revealFrom(s.seen, s.map, s.player);
    for (let w = 1; w <= width; w++) {
      assert.ok(view.includes(index(5, w)));
      assert.equal(seen[index(5, w)], 1);
      assert.ok(!view.includes(index(6, w)));
      assert.equal(seen[index(6, w)], 0);
    }
  });
}

test("広い通路では既知でも壁の裏や曲がり角の先は見えない", () => {
  const s = fromAscii(["#########", "#@..#m..#", "#.......#", "######..#", "######m.#", "#########"]);
  s.seen.fill(1);
  const sees = heroSight(s);
  for (const m of s.monsters) assert.ok(!sees(m));
  assert.ok(sees({ x: 3, y: 2 }));
});
