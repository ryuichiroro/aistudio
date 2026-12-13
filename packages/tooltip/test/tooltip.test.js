import { test } from "node:test";
import assert from "node:assert/strict";
import { placeBeside, placeTooltip } from "@kit/tooltip";

const viewport = { width: 400, height: 600 };
const tip = { width: 100, height: 40 };

test("上に余裕があれば基準の上に中央揃えで出す", () => {
  const p = placeTooltip({ left: 150, top: 300, width: 40, height: 40 }, tip, viewport, 6);
  assert.deepEqual(p, { left: 120, top: 254 });
});

test("上に入らなければ下に出す", () => {
  const p = placeTooltip({ left: 150, top: 20, width: 40, height: 40 }, tip, viewport, 6);
  assert.deepEqual(p, { left: 120, top: 66 });
});

test("左右の端からはみ出さない", () => {
  assert.equal(placeTooltip({ left: 0, top: 300, width: 20, height: 20 }, tip, viewport).left, 6);
  assert.equal(placeTooltip({ left: 390, top: 300, width: 10, height: 20 }, tip, viewport).left, 294);
});

test("上にも下にも入らなければ画面内に収める", () => {
  const p = placeTooltip({ left: 150, top: 10, width: 40, height: 80 }, { width: 100, height: 70 }, { width: 400, height: 100 }, 6);
  assert.ok(p.top >= 6 && p.top + 70 <= 100);
});

test("画面より大きいときは左上をそろえる", () => {
  const p = placeTooltip({ left: 50, top: 50, width: 10, height: 10 }, { width: 500, height: 40 }, viewport, 6);
  assert.equal(p.left, 6);
});

test("横: 右に出し、入らなければ左、どちらも入らなければ上か下。下端からはみ出さない", () => {
  assert.deepEqual(placeBeside({ left: 100, top: 300, width: 80, height: 30 }, tip, viewport, 6), { left: 186, top: 300 });
  assert.deepEqual(placeBeside({ left: 250, top: 300, width: 80, height: 30 }, tip, viewport, 6), { left: 144, top: 300 });
  const wide = { left: 50, top: 300, width: 300, height: 30 };
  assert.deepEqual(placeBeside(wide, tip, viewport, 6), placeTooltip(wide, tip, viewport, 6));
  assert.equal(placeBeside({ left: 100, top: 590, width: 80, height: 30 }, tip, viewport, 6).top, 554);
});
