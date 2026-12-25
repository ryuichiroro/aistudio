// 地図のアイテムで赤くなる、大ボスの部屋（GD 254 章）。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { contrast } from "./contrast.js";
import { chartedBossRoom } from "../src/core/objective.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { TILE } from "../src/data/dungeon.js";
import { MAP_RIM, MAP_VIEW } from "../src/data/map-view.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS, SAVE } from "../src/data/rules.js";
import { drawMap } from "../src/ui/map-view.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {{ x: number, y: number }} Point */
const RED = MAP_VIEW.colors.bossRoom, CELL = 3;
const FRAME = { width: MAP_VIEW.phoneSize.width, height: MAP_VIEW.phoneSize.height };
const isBoss = (/** @type {{ species: string }} */ m) => speciesById(m.species).boss === true;
/** 地図のアイテムを使う @param {GameState} s @returns {GameState} */
const chart = (s) => reduce({ ...s, inventory: ["chart"] }, { type: "use", index: 0 });
const lastFloor = (seed = 7) => createGame(seed, { startFloor: FLOORS.last });
const room = (/** @type {GameState} */ s) => /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);

/** 赤く塗ったマスのうち、canvas に入るもの @param {GameState} s @param {boolean} full @param {{ width: number, height: number }} [frame] */
function redCells(s, full, frame) {
  /** @type {Point[]} */
  const out = [];
  const ctx = { fillStyle: "", clearRect() {}, strokeText() {}, fillText() {}, fillRect(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) {
    if (ctx.fillStyle === RED && x < canvas.width && y < canvas.height && x + w > 0 && y + h > 0) out.push({ x, y });
  } };
  const canvas = /** @type {any} */ (Object.assign(new El(), { width: 0, height: 0, getContext: () => ctx }));
  drawMap(canvas, s, CELL, full, frame);
  return out;
}
/** 部屋の床 @param {GameState} s */
function floorOf(s) {
  const r = room(s), { tiles, width } = s.map;
  return tiles.flatMap((t, i) => {
    const x = i % width, y = Math.floor(i / width);
    return t !== TILE.wall && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h ? [{ x: x * CELL, y: y * CELL }] : [];
  });
}

test("地図のアイテムを使うと、大ボスの部屋の床だけが赤い（大きい地図と PC の小さい地図）。大ボスが動いても同じ部屋", () => {
  for (let seed = 1; seed <= 4; seed++) {
    const s = lastFloor(seed), used = chart(s);
    assert.deepEqual(chartedBossRoom(used), s.bossRoom);
    const moved = { ...used, monsters: used.monsters.map((m) => (isBoss(m) ? { ...m, x: used.player.x, y: used.player.y } : m)) };
    for (const state of [used, moved]) for (const full of [true, false]) assert.deepEqual(redCells(state, full), floorOf(used), `シード ${seed}`);
  }
});

test("使う前（歩いて見つけただけ）・大ボスのいない階・倒したあと・次の階では赤くない", () => {
  const s = lastFloor();
  const walked = { ...s, seen: s.seen.map(() => 1) };
  const used = chart(s);
  const beaten = { ...used, monsters: used.monsters.filter((m) => !isBoss(m)) };
  const upstairs = chart(createGame(7, { startFloor: 1 }));
  assert.equal(upstairs.charted, undefined);
  for (const state of [walked, beaten, upstairs]) {
    assert.equal(chartedBossRoom(state), null);
    assert.deepEqual(redCells(state, true), []);
  }
});

test("スマホの小さい地図は、部屋が映る範囲に入ると赤く、範囲の外なら赤が出ない", () => {
  const s = chart(lastFloor()), r = room(s);
  const at = (/** @type {number} */ x) => ({ ...s, player: { ...s.player, x, y: r.y + Math.floor(r.h / 2) } });
  const half = Math.ceil(FRAME.width / CELL / 2) + 1;
  const [left, right] = [r.x - 1, r.x + r.w];
  assert.ok(redCells(at(left), false, FRAME).length > 0 && redCells(at(right), false, FRAME).length > 0, "入口のそば");
  for (const x of [left - half, right + half]) assert.deepEqual(redCells(at(x), false, FRAME), [], `範囲の外 ${x}`);
});

test("保存して再開しても赤いまま。前の形式のセーブは、赤くせずに続けられる", () => {
  const used = chart(lastFloor());
  const loaded = JSON.parse(JSON.stringify(used));
  assert.ok(isSavedGame(loaded));
  assert.deepEqual(redCells(loaded, true), floorOf(used));
  assert.equal(isSavedGame({ ...used, charted: 1 }), false);
  const { charted: _, ...old } = used;
  for (const before of [old, { ...old, bossRoom: null }]) {
    const next = migrateSavedGame(JSON.parse(JSON.stringify(before)), SAVE.version - 1);
    assert.ok(isSavedGame(next));
    assert.deepEqual(redCells(next, true), []);
    assert.equal(reduce(next, { type: "wait" }).turn, next.turn + 1);
  }
});

test("赤い床でも、印の外側のふちは床と 3:1 以上", () => {
  assert.ok(contrast(RED, MAP_RIM.color) >= 3);
});
