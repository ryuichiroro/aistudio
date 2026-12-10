import { test } from "node:test";
import assert from "node:assert/strict";
import { composeLayers, attachLayer } from "@kit/pixel";

const BASE = Object.freeze({ rows: ["aaa", "a.a", "aaa"], palette: { ".": null, a: "#111" } });
const DOT = Object.freeze({ ".": null, b: "#eee" });

test("composeLayers は後のレイヤーを上に重ね、透明は下を残す", () => {
  const out = composeLayers([BASE, { rows: [".b", "b."], palette: DOT, x: 1, y: 0 }]);
  assert.deepEqual(out.rows, ["aab", "aba", "aaa"]);
  assert.deepEqual(out.palette, { ".": null, a: "#111", b: "#eee" });
});

test("composeLayers ははみ出しを切り、負のずれも使える", () => {
  const out = composeLayers([BASE, { rows: ["bb", "bb"], palette: DOT, x: -1, y: 2 }]);
  assert.deepEqual(out.rows, ["aaa", "a.a", "baa"]);
});

test("composeLayers は同じ記号で色が違うと Error、同じ色なら共有できる", () => {
  assert.throws(() => composeLayers([BASE, { rows: ["a"], palette: { a: "#f00" } }]), /記号「a」/);
  assert.deepEqual(composeLayers([BASE, { rows: ["a"], palette: { a: "#111" }, x: 1, y: 1 }]).rows, ["aaa", "aaa", "aaa"]);
});

test("composeLayers はパレットにない記号で Error", () => {
  assert.throws(() => composeLayers([BASE, { rows: ["z"], palette: DOT }]), /パレットにない記号/);
});

const SWORD = Object.freeze({
  palette: DOT,
  poses: { default: { rows: ["b", "b"], pivot: { x: 0, y: 1 } }, up: { rows: ["bb"], pivot: { x: 1, y: 0 } } },
});

test("attachLayer は付け根を取り付け位置に合わせる", () => {
  assert.deepEqual(attachLayer(SWORD, { x: 2, y: 2 }), { rows: ["b", "b"], palette: DOT, x: 2, y: 1 });
});

test("attachLayer は pose の絵を使い、無ければ default", () => {
  assert.deepEqual(attachLayer(SWORD, { x: 2, y: 2, pose: "up" }).rows, ["bb"]);
  assert.equal(attachLayer(SWORD, { x: 2, y: 2, pose: "up" }).x, 1);
  assert.deepEqual(attachLayer(SWORD, { x: 0, y: 0, pose: "none" }).rows, ["b", "b"]);
});

test("取り付けた絵はコマが動いても同じ相対位置に重なる", () => {
  const frames = [{ base: ["...", "...", "..."], hand: { x: 0, y: 2 } }, { base: ["...", "...", "..."], hand: { x: 1, y: 1 } }];
  const out = frames.map((f) => composeLayers([{ rows: f.base, palette: DOT }, attachLayer(SWORD, f.hand)]).rows);
  assert.deepEqual(out, [["...", "b..", "b.."], [".b.", ".b.", "..."]]);
});
