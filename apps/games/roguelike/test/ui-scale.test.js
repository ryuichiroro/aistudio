import assert from "node:assert/strict";
import { test } from "node:test";
import { SHEET_FIT, UI_SCALE } from "../src/data/view.js";
import { fitZoom, sheetStacked, uiScale } from "../src/ui/ui-scale.js";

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

test("ステータス画面の縮小率は、並べ直したあとの大きさで決める", () => {
  // 幅が足りないと 2 列で高さ 900、縮めて幅が広がると 3 列で高さ 600（どちらも縮める前の px）
  const sheet = (/** @type {number} */ width, /** @type {number} */ height) => (/** @type {number} */ zoom) => (width / zoom >= 1080 ? 600 : 900) <= height / zoom;
  assert.equal(fitZoom(sheet(1200, 600), 1.35), 1, "3 列で収まれば縮めない");
  assert.equal(fitZoom(sheet(950, 535), 1.35), 0.87, "2 列の高さから決めると 0.59 まで縮んでしまう");
  assert.equal(fitZoom(sheet(1200, 480), 1.5), 0.8, "列の数が変わらなければ、高さの比");
});

test("ステータス画面は、入らなくても画面上で 1 倍より小さくしない。スマホでは縮めない", () => {
  const never = () => false;
  assert.equal(SHEET_FIT.minScale, 1);
  assert.equal(fitZoom(never, 1), 1);
  for (const scale of [1.05, 1.35, 1.5]) {
    const shown = fitZoom(never, scale) * scale;
    assert.ok(shown >= 1 && shown < 1.02, `${scale} 倍の画面で ${shown}`);
  }
});

test("ステータス画面の列は、スマホでは縦に積み、PC では横に並べる", () => {
  assert.equal(sheetStacked(390), true);
  for (const [w, h] of [[1366, 768], [1920, 1080]]) assert.equal(sheetStacked(w / uiScale(w, h)), false);
});
