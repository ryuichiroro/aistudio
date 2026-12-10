import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { facingAfter, faceToward } from "../src/ui/facing.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] };
const S = fromAscii(["#######", "#.....#", "#.@...#", "#..m..#", "#######"], ROOM);

test("移動した方向を向く（8 方向すべて。壁で進めなくても向く）", () => {
  for (const dir of DIRECTIONS) assert.equal(facingAfter("s", { type: "move", dir }, S), dir);
  const wall = fromAscii(["#####", "#@..#", "#####"]);
  assert.equal(facingAfter("e", { type: "move", dir: "n" }, wall), "n");
});

test("攻撃した相手の方向を向く。攻撃できない相手なら変えない", () => {
  assert.equal(facingAfter("n", { type: "attack", id: 1 }, S), "se");
  const far = fromAscii(["#######", "#.....#", "#.@.m.#", "#.....#", "#######"], ROOM);
  assert.equal(facingAfter("n", { type: "attack", id: 1 }, far), "n");
});

test("足踏み・アイテムの使用（投げるのを含む）・拾う・装備では向きを変えない", () => {
  for (const action of [
    { type: "wait" }, { type: "use", index: 0 }, { type: "use", index: 0, dir: "e" }, { type: "pickup" }, { type: "equip", index: 0, target: "player" }, { type: "drop", index: 0 },
  ]) assert.equal(facingAfter("w", /** @type {import("../src/core/reduce.js").Action} */ (action), S), "w", action.type);
});

test("眠っている間・申し出やスキル習得の確認中・冒険が終わったあとは変えない", () => {
  const move = /** @type {const} */ ({ type: "move", dir: "e" });
  assert.equal(facingAfter("w", move, { ...S, player: { ...S.player, ail: { sleep: 2, poison: 0, bind: 0 } } }), "w");
  assert.equal(facingAfter("w", move, { ...S, offer: /** @type {any} */ ({}) }), "w");
  assert.equal(facingAfter("w", move, { ...S, skillOffer: /** @type {any} */ ({}) }), "w");
  assert.equal(facingAfter("w", move, { ...S, status: "dead" }), "w");
});

test("クリックしたマスの方向を向く（離れていても 8 方向に丸める）。自分のマスなら変えない", () => {
  const p = { x: 5, y: 5 };
  assert.equal(faceToward("s", p, { x: 9, y: 5 }), "e");
  assert.equal(faceToward("s", p, { x: 1, y: 5 }), "w");
  assert.equal(faceToward("s", p, { x: 5, y: 0 }), "n");
  assert.equal(faceToward("n", p, { x: 5, y: 8 }), "s");
  assert.equal(faceToward("s", p, { x: 8, y: 1 }), "ne");
  assert.equal(faceToward("s", p, { x: 2, y: 9 }), "sw");
  assert.equal(faceToward("s", p, { x: 6, y: 6 }), "se");
  assert.equal(faceToward("s", p, { x: 4, y: 4 }), "nw");
  assert.equal(faceToward("e", p, p), "e");
});
