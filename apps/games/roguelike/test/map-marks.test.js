// 地図の印と凡例（GD 238 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { MAP_RIM, MAP_SIGNS } from "../src/data/map-view.js";
import { THEMES, themeKey } from "../src/data/themes/index.js";
import { FLOORS } from "../src/data/rules.js";
import { drawMapSign, legendSigns, mapMarks } from "../src/ui/map-marks.js";
import { mapColors } from "../src/ui/scenery.js";
import { contrast } from "./contrast.js";

/** @typedef {import("../src/data/map-view.js").MapSign} MapSign */
const SIGNS = /** @type {MapSign[]} */ (Object.keys(MAP_SIGNS));

/** 印を塗った矩形 @param {MapSign} sign @param {number} cell */
function painted(sign, cell) {
  /** @type {{ color: string, x: number, y: number, w: number, h: number }[]} */
  const out = [];
  drawMapSign(/** @type {any} */ ({ fillStyle: "", fillRect(/** @type {number[]} */ ...[x, y, w, h]) { out.push({ color: this.fillStyle, x, y, w, h }); } }), sign, 0, 0, cell);
  return out;
}
/** 塗ったあとの絵（"x,y" → 色） @param {ReturnType<typeof painted>} rects */
const pixels = (rects) => {
  const map = new Map();
  for (const r of rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) map.set(`${x},${y}`, r.color);
  return map;
};

test("全体マップに出る印は、すべて凡例に載り、出ていない印は載らない", () => {
  for (let floor = 1; floor <= FLOORS.last; floor++) for (let seed = 1; seed <= 4; seed++) {
    const s = createGame(seed, { startFloor: floor });
    for (const seen of [0, 1]) {
      s.seen = s.seen.map(() => seen);
      if (seen && s.monsters[0]) s.monsters[0].nushi = true;
      if (seen && s.waypoints?.[0]) s.waypoints[0].lit = true;
      const marks = mapMarks(s, true);
      assert.deepEqual([...legendSigns(marks)].sort(), [...new Set(marks.map((m) => m.sign))].sort(), `${floor}F シード ${seed}`);
      const small = new Set(marks.map((m) => m.sign));
      assert.ok(mapMarks(s, false).every((m) => small.has(m.sign)), "小さい地図の印も同じ種類");
      if (!seen) assert.ok(marks.every((m) => ["self", "way", "waypointDark", "nushi", "ally"].includes(m.sign)), "見ていない場所のものは出さない");
    }
  }
});

test("階段は、前に立つ中ボスの印より上に描く", () => {
  const s = createGame(3, { startFloor: 2 });
  s.seen = s.seen.map(() => 1);
  const boss = s.monsters.find((m) => m.home);
  assert.ok(boss);
  Object.assign(boss, { metTurn: 0, disguised: false });
  const order = mapMarks(s, true).map((m) => m.sign);
  assert.ok(order.includes("midboss") && order.indexOf("stairs") > order.indexOf("midboss"));
});

test("印はどれも名前があり、互いに違う絵で、床のマスより大きい", () => {
  for (const cell of [3, 5, 9, 16]) {
    const looks = SIGNS.map((sign) => {
      const rects = painted(sign, cell);
      const wide = Math.max(...rects.map((r) => r.x + r.w)) - Math.min(...rects.map((r) => r.x));
      assert.ok(MAP_SIGNS[sign].label.length > 0 && wide > cell, `${sign} ${cell}px`);
      return JSON.stringify([...pixels(rects)].sort());
    });
    assert.equal(new Set(looks).size, SIGNS.length, `${cell}px`);
  }
});

test("どの景色の床でも、印の外側のふちは床と 3:1 以上、ふちのすぐ内側もふちと 3:1 以上", () => {
  const floors = THEMES.flatMap((t) => [0, 1, 2].map((look) => mapColors(themeKey(t.id, look)).floor));
  for (const floor of floors) assert.ok(contrast(floor, MAP_RIM.color) >= 3, floor);
  for (const sign of SIGNS) {
    assert.ok(contrast(MAP_SIGNS[sign].parts[0].color, MAP_RIM.color) >= 3, sign);
    for (const cell of [3, 9]) { // 床に接するドットは、すべてふちの色
      const map = pixels(painted(sign, cell));
      for (const [at, color] of map) {
        const [x, y] = at.split(",").map(Number);
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !map.has(`${x + dx},${y + dy}`))) assert.equal(color, MAP_RIM.color, `${sign} ${cell}px`);
      }
    }
  }
});

test("道しるべは、灯すと中まで明るくなる", () => {
  const [dark, lit] = /** @type {const} */ (["waypointDark", "waypoint"]).map((sign) => pixels(painted(sign, 9)).get("0,1"));
  assert.equal(dark, MAP_RIM.color);
  assert.notEqual(lit, MAP_RIM.color);
});
