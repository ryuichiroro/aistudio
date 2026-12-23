// 全体マップの拡大（GD 61 章）の大きさ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { fullCellPx, wideCellPx } from "../src/ui/map-view.js";
import { layoutFor } from "../src/data/dungeon.js";
import { FLOORS } from "../src/data/rules.js";
import { MAP_VIEW } from "../src/data/map-view.js";

test("普段は枠に収まり、拡大するとどの画面でも大きくなる", () => {
  for (const board of [{ width: 348, height: 360 }, { width: 400, height: 520 }, { width: 560, height: 330 }, { width: 940, height: 670 }, { width: 1580, height: 1030 }]) {
    for (let floor = 1; floor <= FLOORS.last; floor++) {
      const map = layoutFor(floor);
      const name = `${board.width}x${board.height} ${floor}F`;
      const [fit, big] = [false, true].map((z) => fullCellPx(board, map, z));
      assert.ok(fit * map.width <= board.width && fit * map.height <= board.height, name);
      assert.ok(big >= MAP_VIEW.zoomCellPx && big >= fit * 2, `${name}: ${fit} → ${big}`);
    }
  }
});

test("広い画面では、使える広さいっぱいの整数のマスになり、どの階もはみ出さない", () => {
  for (const ratio of [1, 1.25, 1.35, 1.5, 3]) for (const room of [{ width: 660, height: 380 }, { width: 926, height: 430 }, { width: 930, height: 545 }, { width: 700, height: 200 }]) {
    for (let floor = 1; floor <= FLOORS.last; floor++) {
      const map = layoutFor(floor);
      const name = `${room.width}x${room.height}@${ratio} ${floor}F`;
      const cell = wideCellPx(room, map, ratio, false);
      const inside = (/** @type {number} */ c) => c * map.width <= room.width * ratio && c * map.height <= room.height * ratio;
      assert.ok(Number.isInteger(cell) && inside(cell), name);
      assert.ok(!inside(cell + 1), `${name}: まだ広げられる`);
      assert.ok(wideCellPx(room, map, ratio, true) >= cell * 2, `${name}: 拡大`);
    }
  }
});
