// 全体マップの大きさ（GD 61・238 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { fitCellPx, fromLens, mapLens, toLens, wholeMap } from "../src/ui/map-lens.js";
import { layoutFor } from "../src/data/dungeon.js";
import { FLOORS } from "../src/data/rules.js";
import { MAP_VIEW } from "../src/data/map-view.js";

const ROOMS = [{ width: 330, height: 223 }, { width: 660, height: 380 }, { width: 926, height: 430 }, { width: 930, height: 545 }, { width: 700, height: 200 }];

test("使える広さいっぱいの整数のマスになり、どの階も全体が見える", () => {
  for (const ratio of [1, 1.25, 1.35, 1.5, 3]) for (const room of ROOMS) for (let floor = 1; floor <= FLOORS.last; floor++) {
    const map = layoutFor(floor), name = `${room.width}x${room.height}@${ratio} ${floor}F`;
    const cell = fitCellPx(room, map, ratio), lens = mapLens(wholeMap(), room, map, ratio);
    const inside = (/** @type {number} */ c) => c * map.width <= room.width * ratio && c * map.height <= room.height * ratio;
    assert.ok(Number.isInteger(cell) && inside(cell) && !inside(cell + 1), name);
    assert.deepEqual(lens, { cell, width: map.width * cell, height: map.height * cell, left: 0, top: 0 }, name);
  }
});

test("拡大率は上限と下限に収まり、地図の外は映さず、位置の計算は行って戻ると同じ", () => {
  for (const ratio of [1, 1.35, 3]) for (const room of ROOMS) {
    const map = layoutFor(1), fit = fitCellPx(room, map, ratio);
    for (const [rate, x, y] of [[0.1, -5, -5], [2, 10.3, 7.7], [3.3, 999, 999], [99, -9, 999]]) {
      const lens = mapLens({ rate, x, y }, room, map, ratio);
      assert.ok(lens.cell >= fit && lens.cell <= fit * MAP_VIEW.maxZoom);
      assert.ok(lens.left >= 0 && lens.top >= 0 && lens.left + lens.width <= map.width * lens.cell && lens.top + lens.height <= map.height * lens.cell);
      const p = fromLens(lens, toLens(lens, { x: 12.5, y: 8.25 }));
      assert.ok(Math.abs(p.x - 12.5) < 1e-9 && Math.abs(p.y - 8.25) < 1e-9);
    }
  }
});
