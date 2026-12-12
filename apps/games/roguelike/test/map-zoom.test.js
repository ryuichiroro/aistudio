// 全体マップの拡大（GD 61 章）の大きさ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { fullCellPx } from "../src/ui/map-view.js";
import { layoutFor } from "../src/data/dungeon.js";
import { FLOORS } from "../src/data/rules.js";
import { MAP_VIEW } from "../src/data/view.js";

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
