// まだ先がある所の印（GD 217 章）: まとめる・絞る・途中の端に付ける・残っていれば必ず付く。
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS, step, toIndex } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createGame } from "../src/core/reduce.js";
import { distance } from "../src/core/body.js";
import { canStep, isWalkable } from "../src/core/map.js";
import { revealFrom, roomAt } from "../src/core/vision.js";
import { openWays } from "../src/core/ways.js";
import { TILE } from "../src/data/dungeon.js";
import { WAYS } from "../src/data/first-steps.js";
import { MAP_RIM, MAP_SIGNS } from "../src/data/map-view.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 図と、見えている範囲（1 が見えている。省くと全部）から state を作る。
 * @param {string[]} rows @param {{ x: number, y: number, w: number, h: number }[]} rooms @param {string[]} [seen]
 */
function scene(rows, rooms, seen) {
  const s = fromAscii(rows, { rooms });
  s.seen = seen ? seen.join("").split("").map(Number) : s.seen.map(() => 1);
  return s;
}
const at = (/** @type {GameState} */ s) => openWays(s).map((w) => [w.at.x, w.at.y]);

const PAIR = ["#############", "#...#####...#", "#.@.........#", "#...#####...#", "#############"];
const PAIR_ROOMS = [{ x: 1, y: 1, w: 3, h: 3 }, { x: 9, y: 1, w: 3, h: 3 }];

test("短い通路の両端が見えていて間が見えていなければ、＋ は主人公に近いほうの 1 つだけ", () => {
  const s = scene(PAIR, PAIR_ROOMS, ["1111100011111", "1111100011111", "1111100011111", "1111100011111", "1111100011111"]);
  assert.deepEqual(at(s), [[4, 2]]);
  Object.assign(s.player, { x: 9, y: 2 });
  assert.deepEqual(at(s), [[8, 2]]);
});

test("両側の部屋と通路が全部見えていれば、通っていない入口にも付かない", () => {
  assert.deepEqual(at(scene(PAIR, PAIR_ROOMS)), []);
});

test("途中までしか見えていない通路は、見えている端に付き、歩いて先が全部見えると消える", () => {
  const s = scene(PAIR, PAIR_ROOMS, ["1111110000000", "1111110000000", "1111110000000", "1111110000000", "1111110000000"]);
  assert.deepEqual(at(s), [[5, 2]]);
  assert.deepEqual(openWays(s)[0].toward, { x: 1, y: 0 });
  /** @type {number[][]} */
  const marks = [];
  for (let x = 3; x <= 9; x++) {
    Object.assign(s.player, { x, y: 2 });
    s.seen = revealFrom(s.seen, s.map, s.player);
    marks.push(at(s).flat());
  }
  assert.deepEqual(marks.at(-1), []);
  assert.ok(marks.some((m) => m.length > 0));
});

test("隣り合う入口と、1 マスおきの入口の ＋ は 1 つにまとまる", () => {
  const rows = ["#########", "#.##.#.##", "#.##.#.##", "#.......#", "#...@...#", "#########"];
  const s = scene(rows, [{ x: 1, y: 3, w: 7, h: 2 }], ["000000000", "000000000", "111111111", "111111111", "111111111", "111111111"]);
  assert.equal(at(s).length, 2); // (4,2) と (6,2) は近いので 1 つ、(1,2) は離れている
  assert.ok(at(s).some(([x]) => x === 1));
});

test("行き止まりの奥が見えていれば付かず、分かれ道の離れた端は別々に付く", () => {
  assert.deepEqual(at(scene(["######", "#@...#", "######"], [{ x: 1, y: 1, w: 1, h: 1 }])), []);
  const long = "#".repeat(30);
  const rows = [long, `#@${".".repeat(26)}.#`, `${"#".repeat(14)}.${"#".repeat(15)}`, `${"#".repeat(14)}.${"#".repeat(15)}`, long];
  const seen = rows.map((r) => r.split("").map((_, x) => (x <= 3 || x >= 26 ? 1 : 0)).join(""));
  assert.equal(at(scene(rows, [], seen)).length, 2);
});

test("印は、まだ見つけていない中ボス・階段・部屋の置き場所で変わらない", () => {
  const seen = ["1111110000000", "1111110000000", "1111110000000", "1111110000000", "1111110000000"];
  const s = scene(PAIR, PAIR_ROOMS, seen);
  const expected = openWays(s);
  const tiles = s.map.tiles.slice();
  tiles[1 * 13 + 10] = TILE.stairs;
  assert.deepEqual(openWays({ ...s, map: { ...s.map, tiles } }), expected);
  assert.deepEqual(openWays({ ...s, map: { ...s.map, rooms: [PAIR_ROOMS[0]] } }), expected);
  assert.deepEqual(openWays({ ...s, monsters: [{ ...fromAscii(["m@"]).monsters[0], x: 10, y: 1 }] }), expected);
});

/** 見えている床から歩いて行ける、まだ見ていない床があるか @param {GameState} s */
function hasMore(s) {
  return s.map.tiles.some((_, i) => {
    const p = { x: i % s.map.width, y: Math.floor(i / s.map.width) };
    return s.seen[i] === 1 && isWalkable(s.map, p) && DIRECTIONS.some((d) => { const q = step(p, d); return canStep(s.map, p, q) && s.seen[toIndex(q, s.map.width)] !== 1; });
  });
}

/** 分かれ道のない、まだ見ていない通路だけで a から出られる、見えているマス（本体とは別の素直な書き方） @param {GameState} s @param {Point} a @returns {Point[]} */
function otherEnd(s, a) {
  const next = (/** @type {Point} */ p) => /** @type {const} */ (["n", "e", "s", "w"]).map((d) => step(p, d)).filter((q) => isWalkable(s.map, q));
  const known = (/** @type {Point} */ p) => s.seen[toIndex(p, s.map.width)] === 1;
  return next(a).filter((p) => !known(p)).flatMap((first) => {
    let [before, p] = [a, first];
    for (let i = 0; i < 200; i++) {
      if (known(p)) return [p];
      const ways = next(p);
      if (roomAt(s.map, p) || ways.length !== 2) return [];
      [before, p] = [p, /** @type {Point} */ (ways.find((q) => q.x !== before.x || q.y !== before.y))];
    }
    return [];
  });
}

test("1000 個のシードで、＋ は重ならず、1 本の通路に 1 つまでで、行ける所が残っていれば 1 つ以上ある", () => {
  let marks = 0, merged = 0;
  for (let seed = 1; seed <= 1000; seed++) {
    const s = createGame(seed, { startFloor: 1 + (seed % 5) });
    const rng = createRng(seed);
    const cells = s.map.tiles.flatMap((_, i) => { const p = { x: i % s.map.width, y: Math.floor(i / s.map.width) }; return isWalkable(s.map, p) ? [p] : []; });
    for (let look = 0; look < 4; look++) {
      for (let n = 0; n < 8; n++) { // 部屋と通路のあちこちから見えるものを足す（道しるべなどで飛んだときも含む）
        Object.assign(s.player, rng.pick(cells));
        s.seen = revealFrom(s.seen, s.map, s.player);
      }
      const ways = openWays(s).map((w) => w.at);
      assert.equal(ways.length > 0, hasMore(s), `シード ${seed}: 残っていれば付き、なければ付かない`);
      ways.forEach((a, i) => ways.slice(i + 1).forEach((b) => assert.ok(distance(a, b) >= WAYS.spacing, `シード ${seed}: ${JSON.stringify([a, b])}`)));
      for (const a of ways) for (const end of otherEnd(s, a)) {
        merged += 1;
        assert.ok(!ways.some((b) => b !== a && b.x === end.x && b.y === end.y), `シード ${seed}: 同じ通路の両端 ${JSON.stringify([a, end])}`);
      }
      marks += ways.length;
    }
    s.seen = s.seen.map(() => 1);
    assert.deepEqual(openWays(s), []);
  }
  assert.ok(marks > 5000 && merged > 100, `印 ${marks}・両端が見えた通路 ${merged}`);
  assert.ok(WAYS.spacing > MAP_SIGNS.way.parts[0].size + MAP_RIM.size * 2, "印の大きさより離す");
});
