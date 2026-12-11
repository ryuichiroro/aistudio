import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScale, scrollOffset } from "../src/ui/camera.js";

test("拡大率は短い辺に minCells マス入る最大の整数倍", () => {
  assert.equal(fitScale(1080, 900, 16, 11, 12), 5); // 900 / 176 = 5.1
  assert.equal(fitScale(2000, 2000, 16, 11, 4), 4); // 上限
  assert.equal(fitScale(100, 100, 16, 11, 4), 1); // 狭くても 1 倍
});

test("スクロールはマップの端でも常にプレイヤーを中央に置く（GD 26.4）", () => {
  assert.equal(scrollOffset(24, 32, 320), 24 * 32 + 16 - 160);
  assert.equal(scrollOffset(0, 32, 320), 16 - 160, "左端: マップの外を見せる");
  assert.equal(scrollOffset(47, 32, 320), 47 * 32 + 16 - 160, "右端も止めない");
  assert.equal(scrollOffset(5, 10, 200), 55 - 100, "マップが小さくても主人公が中央");
});
