// ログの名前（GD 228 章）: 同じ名前の敵と仲間がいるときだけ「敵の」「仲間の」を付け、見えていない敵がいることは明かさない。
import assert from "node:assert/strict";
import { test } from "node:test";
import { unitName } from "../src/core/unit-name.js";
import { monsterName } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], level: 5 };
const names = (/** @type {any} */ s) => [unitName(s, s.allies[0]), unitName(s, s.monsters[0])];

test("同じ名前の敵と仲間がいるときだけ、両方に付く", () => {
  assert.deepEqual(names(fromAscii(["#######", "#M@m..#", "#######"], ROOM)), ["仲間のモコリ", "敵のモコリ"]);
  assert.deepEqual(names(fromAscii(["#######", "#M@u..#", "#######"], ROOM)), ["モコリ", "ツノウサ"]);
  const s = fromAscii(["#######", "#M@m..#", "#######"], ROOM);
  s.monsters[0].shiny = true;
  assert.deepEqual(names(s), ["仲間のモコリ", `敵の${monsterName(s.monsters[0])}`], "色違いの印だけの違いは、同じ名前とみなす");
  assert.deepEqual(names({ ...s, quiet: true }), ["モコリ", monsterName(s.monsters[0])], "自動プレイでは調べない");
});

test("見えない・化けた・土の中の敵がいることは、仲間の名前から分からない", () => {
  const far = fromAscii(["##########", "#M@.######", "########m#", "##########"], ROOM);
  assert.equal(unitName(far, far.allies[0]), "モコリ");
  for (const hide of [{ disguised: true }, { under: 2 }]) {
    const s = fromAscii(["#######", "#M@m..#", "#######"], ROOM);
    Object.assign(s.monsters[0], hide);
    assert.equal(unitName(s, s.allies[0]), "モコリ", JSON.stringify(hide));
  }
});

test("戦闘のログに付き、敵を倒したあとは今までの文に戻る", () => {
  let s = fromAscii(["#######", "#M@m..#", "#######"], ROOM);
  s.monsters[0].hp = 1;
  for (let i = 0; i < 10 && s.monsters.length; i++) s = reduce(s, { type: "attack", dir: "e" });
  assert.ok(s.log.some((l) => l.includes("敵のモコリを倒した")), s.log.join("\n"));
  assert.equal(unitName(s, s.allies[0]), "モコリ");
});
