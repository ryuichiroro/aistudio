// 仲間の墓（GD 43 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { chebyshev } from "@kit/grid";
import { createGame, reduce } from "../src/core/reduce.js";
import { hurtParty } from "../src/core/actions.js";
import { callBack } from "../src/core/revive.js";
import { enterFloor } from "../src/core/floor.js";
import { isSavedGame } from "../src/core/save.js";
import { itemById } from "../src/data/items.js";
import { SFX } from "../src/data/sound.js";
import { TILE } from "../src/data/dungeon.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { cellNames } from "../src/ui/cell-names.js";
import { fromAscii } from "./helpers.js";

/** @param {string[]} rows 仲間が 1 体（装備 3 つ）いる盤面 */
function party(rows) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.allies[0].equipment = { weapon: "club", armor: "vest", accessory: "sash" };
  return s;
}
const OPEN = ["#######", "#.....#", "#.@M..#", "#.....#", "#######"];
/** @param {ReturnType<typeof party>} s */
const fall = (s) => { const a = s.allies[0]; hurtParty(s, a, 999); return a; };

test("倒れた場所に墓が立ち、装備は墓の隣に 1 つずつ落ちる。持ち物には戻らない", () => {
  const s = party(OPEN);
  const a = fall(s);
  assert.deepEqual(s.graves?.map((g) => [g.x, g.y, g.id]), [[3, 2, a.id]]);
  assert.deepEqual(s.items.map((it) => it.kind).sort(), ["club", "sash", "vest"]);
  assert.equal(new Set(s.items.map((it) => `${it.x},${it.y}`)).size, 3, "重ならない");
  for (const it of s.items) assert.ok(chebyshev(it, { x: 3, y: 2 }) === 1 && (it.x !== 2 || it.y !== 2), "墓の隣で、主人公のマスではない");
  assert.deepEqual([s.inventory, s.allies.length], [[], 0]);
  assert.ok(s.log.some((l) => l.includes(itemById("club").name)));
  assert.ok(cellNames(s, { x: 3, y: 2 }).some((n) => n.endsWith("の墓")));
});

test("隣が埋まっていれば歩いて次に近いマスへ。壁の向こうには落ちない", () => {
  const s = party(["#########", "#@M...#.#", "#########"]);
  s.items = [{ kind: "herb", x: 3, y: 1 }];
  fall(s);
  assert.deepEqual(s.items.slice(1).map((it) => it.x).sort(), [4, 5], "歩いて行ける空きは 2 マス");
  assert.equal(s.inventory.length, 1, "落とせない分は持ち物へ");
});

test("階段の上で倒れたら、墓も装備も階段の上には置かない", () => {
  const s = party(OPEN);
  s.map.tiles[2 * s.map.width + 3] = TILE.stairs;
  fall(s);
  for (const p of [...(s.graves ?? []), ...s.items]) assert.ok(p.x !== 3 || p.y !== 2);
});

test("呼び戻すとその墓は消え、階を移っても消える。途中セーブにも残せる", () => {
  const s = party(OPEN);
  fall(s);
  callBack(s, itemById("homebell"));
  assert.deepEqual([s.graves, s.allies.length], [[], 1]);
  const g = createGame(5);
  const buried = { ...g, graves: [{ x: 1, y: 1, id: 4, name: "x" }] };
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(buried))));
  assert.ok(!isSavedGame({ ...g, graves: [{ x: 1 }] }));
  enterFloor(buried, createRng(1));
  assert.equal(buried.graves, undefined);
});

test("仲間が倒れると悲しい効果音が 1 回鳴り、お別れでは鳴らない", () => {
  const s = party(OPEN);
  const next = structuredClone(s);
  fall(next);
  const names = (/** @type {any} */ a, /** @type {any} */ b, /** @type {any} */ act) => soundCues(a, b, act, 1).map((c) => c.name);
  assert.equal(names(s, next, { type: "wait" }).filter((n) => n === "allyDown").length, 1);
  assert.ok(SFX.allyDown.length > 0);
  const bye = /** @type {const} */ ({ type: "farewell", id: s.allies[0].id });
  const after = reduce(s, bye);
  assert.ok(!names(s, after, bye).includes("allyDown") && !after.graves);
  assert.equal(after.inventory.length, 3, "お別れの装備は持ち物に戻る");
});
