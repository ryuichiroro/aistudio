import { test } from "node:test";
import assert from "node:assert/strict";
import { pointToCell } from "../src/index.js";

test("pointToCell: 要素の左上からの位置をマスに変える（境目は右下のマス）", () => {
  const rect = { left: 10, top: 20 };
  assert.deepEqual(pointToCell(10, 20, rect, { offsetX: 0, offsetY: 0, cellSize: 16 }), { x: 0, y: 0 });
  assert.deepEqual(pointToCell(25.9, 35.9, rect, { offsetX: 0, offsetY: 0, cellSize: 16 }), { x: 0, y: 0 });
  assert.deepEqual(pointToCell(26, 36, rect, { offsetX: 0, offsetY: 0, cellSize: 16 }), { x: 1, y: 1 });
});

test("pointToCell: スクロール・拡大・デバイスピクセル比を反映する。外側や負のスクロールもそのまま", () => {
  const rect = { left: 0, top: 0 };
  assert.deepEqual(pointToCell(5, 5, rect, { offsetX: 64, offsetY: 32, cellSize: 32 }), { x: 2, y: 1 });
  assert.deepEqual(pointToCell(20, 20, rect, { offsetX: 0, offsetY: 0, cellSize: 32, pixelRatio: 2 }), { x: 1, y: 1 });
  assert.deepEqual(pointToCell(5, 5, rect, { offsetX: -40, offsetY: 0, cellSize: 16 }), { x: -3, y: 0 });
  assert.deepEqual(pointToCell(-1, 0, rect, { offsetX: 0, offsetY: 0, cellSize: 16 }), { x: -1, y: 0 });
});
