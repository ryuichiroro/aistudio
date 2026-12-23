import { test } from "node:test";
import assert from "node:assert/strict";
import { placeBeside, placeLeftOf, placeTooltip, placeWithin } from "@kit/tooltip";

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

test("欄の左: 画面の四隅でも画面の中に収まり、欄に重ならない。左に入らなければ上か下", () => {
  const host = { left: 250, top: 0, width: 150, height: 600 };
  for (const left of [250, 330]) for (const top of [0, 300, 580]) {
    const p = placeLeftOf({ left, top, width: 70, height: 20 }, tip, viewport, host, 6);
    assert.ok(p.left >= 6 && p.left + tip.width <= host.left && p.top >= 6 && p.top + tip.height <= viewport.height - 6, JSON.stringify(p));
  }
  const slot = { left: 40, top: 300, width: 80, height: 20 };
  assert.deepEqual(placeLeftOf(slot, tip, viewport, { left: 6, top: 200, width: 388, height: 300 }, 6), placeTooltip(slot, tip, viewport, 6));
});

test("入れ物の中: 幅からはみ出さず、上、下、右、左の順に入る所へ出す", () => {
  const host = { left: 100, top: 200, width: 150, height: 200 };
  assert.deepEqual(placeWithin({ left: 200, top: 300, width: 40, height: 20 }, tip, viewport, host, 6), { left: 150, top: 254 });
  assert.deepEqual(placeWithin({ left: 100, top: 210, width: 40, height: 20 }, tip, viewport, host, 6), { left: 100, top: 236 });
  const low = { left: 50, top: 200, width: 300, height: 60 };
  assert.deepEqual(placeWithin({ left: 60, top: 220, width: 40, height: 20 }, tip, viewport, low, 6), { left: 106, top: 220 });
  assert.deepEqual(placeWithin({ left: 300, top: 220, width: 40, height: 20 }, tip, viewport, low, 6), { left: 194, top: 220 });
  const small = { left: 100, top: 300, width: 120, height: 30 };
  assert.deepEqual(placeWithin({ left: 100, top: 305, width: 100, height: 20 }, tip, viewport, small, 6), { left: 100, top: 259 }, "どこにも入らなければ、左右だけ収める");
});
