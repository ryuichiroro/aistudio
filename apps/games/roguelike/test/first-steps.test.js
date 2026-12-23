// 初めての人のための表示（GD 214 章）: 目的の切り替え、入口の印、動けない理由、床と壁の描き分け。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { objectiveOf } from "../src/core/objective.js";
import { entrances, foundEntrances } from "../src/core/entrances.js";
import { stepBlock, walkBlock, walkStep } from "../src/core/walk.js";
import { TILE } from "../src/data/dungeon.js";
import { MESSAGES } from "../src/data/messages.js";
import { OBJECTIVE_TEXT, WALK_REASON } from "../src/data/first-steps.js";
import { THEMES } from "../src/data/themes/index.js";
import { createClicks } from "../src/input/clicks.js";
import { groundAt } from "../src/ui/ground.js";
import { markRows } from "../src/ui/map-marks.js";
import { mapColors } from "../src/ui/scenery.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** 途中セーブから再開した state @param {GameState} s @returns {GameState} */
const resumed = (s) => {
  const back = JSON.parse(JSON.stringify(s));
  assert.ok(isSavedGame(back));
  return back;
};

test("目的: 中ボスを倒す前と後、見つける前と後で切り替わり、途中セーブから再開しても同じ", () => {
  const s = createGame(3);
  const boss = s.monsters.find((m) => m.home);
  assert.ok(boss);
  delete boss.metTurn;
  const expect = (/** @type {string} */ id, /** @type {GameState} */ state) => {
    assert.equal(objectiveOf(state), id);
    assert.equal(objectiveOf(resumed(state)), id);
  };
  expect("findMidboss", s);
  s.seen[s.map.tiles.indexOf(TILE.stairs)] = 1;
  expect("findMidboss", s);
  Object.assign(boss, { metTurn: 1, disguised: true });
  expect("findMidboss", s); // 化けている間は教えない
  boss.disguised = false;
  expect("midboss", s);
  s.monsters = s.monsters.filter((m) => m !== boss);
  expect("stairs", s);
  s.seen = s.seen.map(() => 0);
  expect("findStairs", s);
  assert.equal(objectiveOf({ ...s, status: "dead" }), null);
  const last = createGame(3, { startFloor: 5 });
  assert.equal(objectiveOf(last), "findBoss");
  assert.equal(objectiveOf({ ...last, bossMet: true }), "boss");
  assert.ok(Object.values(OBJECTIVE_TEXT).every((t) => t.length <= 20), "短く出す");
});

/** 部屋 2 つを通路でつないだ図（右の部屋はまだ見ていない） */
function twoRooms() {
  const s = fromAscii(["############", "#..####....#", "#.@.......##", "#..####....#", "############"], { rooms: [{ x: 1, y: 1, w: 2, h: 3 }, { x: 7, y: 1, w: 4, h: 3 }] });
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) s.seen[y * 12 + x] = 1;
  return s;
}

test("入口の印: 見つけた入口のうち先がまだ見えていないものに付き、先が見えると消える。途中セーブでも残る", () => {
  let s = twoRooms();
  const open = (/** @type {GameState} */ state) => foundEntrances(state).filter((e) => e.open).map((e) => [e.at.x, e.at.y]);
  assert.equal(entrances(s.map).length, 2);
  for (const x of [4, 5, 6]) s.seen[2 * 12 + x] = 0;
  assert.deepEqual(open(s), [[3, 2]], "見ていない入口には付かない");
  assert.deepEqual(foundEntrances(s)[0].toward, { x: 1, y: 0 });
  const before = structuredClone(s);
  const next = reduce(s, { type: "move", dir: "e", bump: false });
  assert.deepEqual(s, before, "入力の state は変えない");
  s = next;
  assert.ok(!open(s).some(([x]) => x === 3), "先が見えると消える");
  assert.deepEqual(open(resumed({ ...createGame(1), map: s.map, seen: s.seen, player: { ...createGame(1).player, x: s.player.x, y: s.player.y } })), open(s));
  for (let i = 0; i < 2; i++) s = reduce(s, { type: "move", dir: "e", bump: false });
  assert.deepEqual(open(s), [[6, 2]], "近づいて見つけた入口に付く");
});

/** 部屋と、1 つの入口から先の地図。seen は見えている列の数 @param {string[]} rows @param {{ x: number, y: number, w: number, h: number }[]} rooms @param {number} seen */
function opening(rows, rooms, seen) {
  const s = fromAscii(rows, { rooms });
  s.seen = s.seen.map((_, i) => (i % s.map.width < seen ? 1 : 0));
  return s;
}
const framed = (/** @type {GameState} */ s) => foundEntrances(s).filter((e) => e.framed).map((e) => [e.at.x, e.at.y]);

test("入口の枠は、先がまだ見えていない幅 1 マスの入口だけに付く", () => {
  const room = { x: 1, y: 1, w: 3, h: 3 }, far = { x: 9, y: 1, w: 2, h: 3 };
  const narrow = ["############", "#...#####..#", "#.@........#", "#...#####..#", "############"];
  assert.deepEqual(framed(opening(narrow, [room, far], 5)), [[4, 2]]);
  assert.deepEqual(framed(opening(narrow, [room, far], 7)), [[4, 2]], "通路の途中まで見えていても、先は残っている");
  assert.deepEqual(framed(opening(narrow, [room, far], 12)), [], "先が全部見えた");
  const wide = ["############", "#..........#", "#.@........#", "#...#####..#", "############"];
  assert.deepEqual(framed(opening(wide, [room, far], 5)), [], "2 マス以上の開口部");
  const corner = ["########", "#......#", "##.@.#.#", "##...#.#", "##...#.#", "########"]; // 上の通路が部屋の角の外を回る
  assert.deepEqual(framed(opening(corner, [{ x: 2, y: 2, w: 3, h: 3 }], 5)), []);
  const bend = ["########", "#####..#", "##.@...#", "##...###", "##...###", "########"]; // 右の入口の上が、角で通路とつながる
  assert.deepEqual(framed(opening(bend, [{ x: 2, y: 2, w: 3, h: 3 }], 6)), []);
});

test("前の版の途中セーブ（通った入口の記録 passed がある・ない）も読める", () => {
  const old = createGame(2);
  assert.ok(isSavedGame(resumed(old)));
  assert.ok(isSavedGame(resumed(/** @type {any} */ ({ ...old, passed: [1, 2] }))));
});

/** 壁の角をはさんだ斜めに敵がいる図 */
const corner = () => {
  const s = fromAscii(["#####", "#@#.#", "#.m.#", "#...#", "#####"]);
  s.seen = s.seen.map(() => 1);
  s.player.skills = [];
  return s;
};

test("壁の角: 斜めの敵に届かない理由が出て、「近づく」は回り込む", () => {
  const s = corner();
  assert.equal(stepBlock(s, "se"), "cornerFoe");
  assert.equal(stepBlock({ ...s, monsters: [] }, "se"), "corner");
  assert.equal(stepBlock(s, "e"), null, "壁は見れば分かる");
  assert.equal(walkStep(s, { goal: { x: 2, y: 2 }, target: 1 }), "s");
  const faced = reduce(s, { type: "attack", dir: "se" });
  assert.equal(faced.log.at(-1), MESSAGES.attackCorner);
  assert.equal(reduce({ ...s, monsters: [] }, { type: "attack", dir: "se" }).log.at(-1), MESSAGES.attackNobody);
});

test("自動移動: 動けないとき・途中で止まったときは理由を出し、動けるときは出さない", () => {
  const s = fromAscii(["##########", "#@..m..#.#", "##########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.seen = s.seen.map(() => 1);
  assert.equal(walkBlock(s, { x: 6, y: 1 }), "foe");
  assert.equal(walkBlock(s, { x: 8, y: 1 }), "unreachable");
  assert.equal(walkBlock(s, { x: 3, y: 0 }), "wall");
  assert.equal(walkBlock(s, { x: -1, y: 0 }), "unknown");
  assert.equal(walkBlock(s, { x: 3, y: 1 }), null);
  let state = /** @type {GameState} */ ({ ...s, monsters: [] });
  /** @type {(string | null)[]} */
  const said = [];
  const none = { close() {}, open() {} };
  const clicks = createClicks({
    state: () => state, canAct: () => true, aiming: () => false, chooseItem() {}, face() {}, input() {}, notice: (t) => { said.push(t); },
    dispatch: (a) => { state = reduce(state, a); }, screen: /** @type {any} */ ({ menu: none, popup: none }),
  });
  clicks.board({ x: 5, y: 1 }, 0, 0);
  assert.deepEqual(said, [null]);
  clicks.board({ x: 5, y: 1 }, 0, 0);
  assert.equal(said.at(-1), WALK_REASON.stopped);
  clicks.board({ x: 8, y: 1 }, 0, 0);
  assert.equal(said.at(-1), WALK_REASON.unreachable);
});

test("床と壁: 南が床の壁だけが手前の面。地図の床は、どの景色・色違いでも壁よりはっきり明るい", () => {
  const s = fromAscii(["####", "#@.#", "####"]);
  s.seen = s.seen.map(() => 1);
  assert.deepEqual([[1, 0], [0, 0], [1, 1], [1, 2]].map(([x, y]) => groundAt(s, x, y)), ["wallFace", "wallTop", "floor", "wallTop"]);
  const light = (/** @type {string} */ hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const t of THEMES) for (let look = 0; look < 3; look++) {
    const { floor, wall } = mapColors(t.id, look);
    assert.ok((light(floor) + 0.05) / (light(wall) + 0.05) >= 2, `${t.id} ${look}: ${floor} ${wall}`);
  }
});

test("地図の印は形が違い、大きさの枠からはみ出さない", () => {
  for (let size = 1; size <= 40; size++) {
    const shapes = /** @type {const} */ (["square", "diamond", "down", "plus", "circle", "lantern"]).map((shape) => {
      const rows = markRows(shape, size);
      assert.ok(rows.every((r) => r.left >= 0 && r.width > 0 && r.left + r.width <= size));
      assert.equal(rows.reduce((sum, r) => sum + r.height, 0), size);
      return JSON.stringify(rows);
    });
    if (size >= 6) assert.equal(new Set(shapes).size, 6, `${size}px`);
  }
});
