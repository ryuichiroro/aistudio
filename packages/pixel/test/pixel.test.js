import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, spriteSize, toColors, swapPalette, drawSprite, pickFrame, flipX } from "@kit/pixel";

const PALETTE = Object.freeze({ ".": null, a: "#111", b: "#eee" });

/** 塗った矩形を記録する ctx と、そこから 1 ドットずつの色を読む関数。 */
function mockContext() {
  /** @type {{ color: unknown, x: number, y: number, w: number, h: number }[]} */
  const rects = [];
  const ctx = {
    fillStyle: /** @type {unknown} */ (""),
    imageSmoothingEnabled: true,
    /** @param {number} x @param {number} y @param {number} w @param {number} h */
    fillRect(x, y, w, h) { rects.push({ color: ctx.fillStyle, x, y, w, h }); },
  };
  /** @param {number} px @param {number} py */
  const colorAt = (px, py) => {
    let found = null;
    for (const r of rects) if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) found = r.color;
    return found;
  };
  return { ctx, rects, colorAt };
}

test("toColors は記号をパレットの色に変え、透明は null", () => {
  assert.deepEqual(toColors(["ab", ".a"], PALETTE), [["#111", "#eee"], [null, "#111"]]);
  assert.deepEqual(spriteSize(["abb", "..."]), { width: 3, height: 2 });
});

test("checkSprite は問題のない絵で空配列", () => {
  assert.deepEqual(checkSprite(["ab", "ba"], PALETTE), []);
});

test("checkSprite は未定義の記号を検出する", () => {
  const problems = checkSprite(["ax", "ay"], PALETTE);
  assert.equal(problems.length, 2);
  assert.ok(problems.some((p) => p.includes("x")) && problems.some((p) => p.includes("y")));
  assert.throws(() => toColors(["ax"], PALETTE), /x/);
});

test("checkSprite は行の長さ違いと空の絵を検出する", () => {
  assert.equal(checkSprite(["ab", "a"], PALETTE).length, 1);
  assert.ok(checkSprite(["ab", "a"], PALETTE)[0].includes("2 行目"));
  assert.equal(checkSprite([], PALETTE).length, 1);
  assert.throws(() => drawSprite(mockContext().ctx, ["ab", "abb"], PALETTE), Error);
});

test("drawSprite は正しい位置に正しい色のドットを scale 倍で描き、ぼかしを切る", () => {
  const { ctx, colorAt } = mockContext();
  drawSprite(ctx, ["ab", ".a"], PALETTE, { x: 10, y: 20, scale: 3 });
  assert.equal(ctx.imageSmoothingEnabled, false);
  assert.equal(colorAt(10, 20), "#111");
  assert.equal(colorAt(12, 22), "#111");
  assert.equal(colorAt(13, 20), "#eee");
  assert.equal(colorAt(15, 22), "#eee");
  assert.equal(colorAt(10, 23), null, "透明は塗らない");
  assert.equal(colorAt(13, 23), "#111");
  assert.equal(colorAt(16, 20), null, "絵の外は塗らない");
});

test("drawSprite は横に続く同じ色をまとめて塗る", () => {
  const { ctx, rects } = mockContext();
  drawSprite(ctx, ["aaab"], PALETTE);
  assert.deepEqual(rects.map((r) => [r.color, r.x, r.w]), [["#111", 0, 3], ["#eee", 3, 1]]);
});

test("drawSprite は整数でない・1 未満の scale を拒む", () => {
  assert.throws(() => drawSprite(mockContext().ctx, ["a"], PALETTE, { scale: 1.5 }), RangeError);
  assert.throws(() => drawSprite(mockContext().ctx, ["a"], PALETTE, { scale: 0 }), RangeError);
});

test("swapPalette は指定した記号だけ差し替え、元のパレットは変えない", () => {
  const shiny = swapPalette(PALETTE, { b: "#f0f" });
  assert.deepEqual(toColors(["ab"], shiny), [["#111", "#f0f"]]);
  assert.equal(PALETTE.b, "#eee");
  const { ctx, colorAt } = mockContext();
  drawSprite(ctx, ["ab"], shiny);
  assert.equal(colorAt(1, 0), "#f0f");
});

test("pickFrame は frameMs ごとにコマを切り替え、最後の次は最初に戻る", () => {
  const frames = ["A", "B"];
  assert.equal(pickFrame(frames, 0, 500), "A");
  assert.equal(pickFrame(frames, 499, 500), "A");
  assert.equal(pickFrame(frames, 500, 500), "B");
  assert.equal(pickFrame(frames, 1000, 500), "A");
  assert.equal(pickFrame(frames, -10, 500), "A");
  assert.equal(pickFrame(["only"], 12345, 500), "only");
  assert.throws(() => pickFrame([], 0, 500), RangeError);
  assert.throws(() => pickFrame(frames, 0, 0), RangeError);
});

test("flipX は各行を左右反転し、記号は 1 文字ずつ扱う", () => {
  assert.deepEqual(flipX(["ab.", ".ba"]), [".ba", "ab."]);
  assert.deepEqual(flipX(["😀a"]), ["a😀"]);
});
