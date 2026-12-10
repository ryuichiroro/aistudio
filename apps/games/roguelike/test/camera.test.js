import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScale, scrollOffset } from "../src/ui/camera.js";

test("拡大率は短い辺に minCells マス入る最大の整数倍", () => {
  assert.equal(fitScale(1080, 900, 16, 11, 12), 5); // 900 / 176 = 5.1
  assert.equal(fitScale(2000, 2000, 16, 11, 4), 4); // 上限
  assert.equal(fitScale(100, 100, 16, 11, 4), 1); // 狭くても 1 倍
});

test("スクロールはプレイヤーを中央に置き、マップの外を見せない", () => {
  assert.equal(scrollOffset(24, 32, 320, 48), 24 * 32 + 16 - 160);
  assert.equal(scrollOffset(0, 32, 320, 48), 0);
  assert.equal(scrollOffset(47, 32, 320, 48), 48 * 32 - 320);
});

test("マップが表示領域より小さければ中央に置く", () => {
  assert.equal(scrollOffset(5, 10, 200, 10), -50);
});
