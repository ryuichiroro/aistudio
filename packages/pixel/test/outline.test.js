import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, outlineOutside } from "@kit/pixel";

const palette = Object.freeze({ ".": null, a: "#111" });
/** 輪郭の色のドットを # にして読む @param {readonly string[]} rows */
const read = (rows) => {
  const out = outlineOutside(rows, palette, "#00f");
  assert.deepEqual(checkSprite(out.rows, out.palette), []);
  return out.rows.map((row) => [...row].map((c) => (out.palette[c] === "#00f" ? "#" : c)).join(""));
};

test("outlineOutside は外側の上下左右にだけ 1 ドットの輪郭を付ける", () => {
  assert.deepEqual(read(["a"]), [".#.", "#a#", ".#."]);
});

test("outlineOutside は囲まれた穴に線を足さず、外とつながるくぼみには付ける", () => {
  assert.deepEqual(read(["aaa", "a.a", "aaa"]), [".###.", "#aaa#", "#a.a#", "#aaa#", ".###."]);
  assert.deepEqual(read(["aaa", "a.a", "a.a"]), [".###.", "#aaa#", "#a#a#", "#a#a#", ".#.#."]);
});
