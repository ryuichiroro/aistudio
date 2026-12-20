import assert from "node:assert/strict";
import { test } from "node:test";
import { SHEET_FIT, UI_SCALE } from "../src/data/view.js";
import { fitZoom, uiScale } from "../src/ui/ui-scale.js";

test("冒険中の画面の倍率は広い画面で 1.5 倍、狭い画面では中身が収まる範囲、スマホは 1 倍", () => {
  assert.equal(uiScale(1920, 953), 1.5);
  assert.equal(uiScale(2560, 1300), 1.5);
  for (const [w, h] of [[360, 640], [390, 844], [844, 390]]) assert.equal(uiScale(w, h), 1);
  for (const [w, h] of [[1280, 800], [1536, 730], [1024, 768]]) {
    const scale = uiScale(w, h);
    assert.ok(scale > 1 && scale < 1.5, `${w}x${h}: ${scale}`);
    assert.ok(w / scale >= UI_SCALE.minWidth - 1e-6 && h / scale >= UI_SCALE.minHeight - 1e-6);
  }
});

test("ステータス画面は高さに収まるまで縮める。読めないほど小さくはしない", () => {
  assert.equal(fitZoom(500, 600, 1.5), 1);
  assert.equal(fitZoom(1000, 800, 1.5), 0.8);
  assert.equal(fitZoom(2000, 400, 1), SHEET_FIT.minScale);
  assert.ok(Math.abs(fitZoom(2000, 400, 1.5) * 1.5 - SHEET_FIT.minScale) < 1e-9);
});
