import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { playerPower, allyPower, boosted } from "../src/core/effective.js";
import { itemById } from "../src/data/items.js";
import { SATIETY } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 9, h: 3 }] };

/**
 * 持ち物を kinds にした state。
 * @param {string[]} rows
 * @param {string[]} kinds
 * @param {object} [options]
 * @returns {GameState}
 */
function withItems(rows, kinds, options = ROOM) {
  const s = fromAscii(rows, options);
  s.inventory = kinds;
  return s;
}

test("命の果実は HP 全回復、分かち薬は自分と仲間全員を回復（最大まで）", () => {
  const s = withItems(["###########", "#@M.......#", "#.........#", "#.........#", "###########"], ["fruit", "tonic"]);
  s.player.hp = 1;
  s.allies[0].hp = 1;
  const full = reduce(s, { type: "use", index: 0 });
  assert.equal(full.player.hp, playerPower(full).hp);
  const party = reduce(s, { type: "use", index: 1 });
  const amount = itemById("tonic").amount;
  assert.equal(party.player.hp, Math.min(playerPower(party).hp, 1 + amount));
  assert.ok(party.allies[0].hp >= Math.min(allyPower(party.allies[0]).hp, 1 + amount));
  assert.ok(party.events.filter((e) => e.kind === "heal").length === 2);
});

test("山盛り粥は満腹度を最大まで回復する", () => {
  const s = withItems(["#####", "#@..#", "#####"], ["porridge"], {});
  s.player.satiety = 3;
  assert.equal(reduce(s, { type: "use", index: 0 }).player.satiety, SATIETY.max);
});

test("つぶて石: 向きがないと使えず、仲間を飛び越えて最初の敵に当たる。壁で止まり、何もなければ外れ", () => {
  const s = withItems(["###########", "#@.M..mk..#", "#.........#", "#.........#", "###########"], ["pebble"], { ...ROOM, level: 9 });
  assert.equal(reduce(s, { type: "use", index: 0 }), s, "向きが要る");
  const before = s.monsters.map((m) => m.hp);
  const hit = reduce(s, { type: "use", index: 0, dir: "e" });
  assert.equal(hit.monsters[0].hp, before[0] - itemById("pebble").amount);
  assert.equal(hit.monsters[1].hp, before[1], "2 体目には当たらない");
  assert.equal(hit.inventory.length, 0);
  assert.equal(hit.turn, 1);
  assert.ok(hit.events.some((e) => e.kind === "damage"));
  const miss = reduce(s, { type: "use", index: 0, dir: "w" });
  assert.match(miss.log.join(""), /何にも当たらなかった/);
});

test("つぶて石で倒せば倒した数に入る", () => {
  const s = withItems(["#########", "#@..m...#", "#.......#", "#.......#", "#########"], ["pebble"], ROOM);
  s.monsters[0].hp = 1;
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  assert.equal(after.kills, 1);
  assert.equal(after.monsters.length, 0);
});

test("轟きの札: 見えている敵すべてにダメージ、見えない敵には効かない", () => {
  const rows = ["##############", "#@..m.k.#....#", "#.......#..h.#", "#.......#....#", "##############"];
  const s = withItems(rows, ["thunder"], { rooms: [{ x: 1, y: 1, w: 7, h: 3 }, { x: 9, y: 1, w: 4, h: 3 }], level: 9 });
  const before = s.monsters.map((m) => m.hp);
  const after = reduce(s, { type: "use", index: 0 });
  const amount = itemById("thunder").amount;
  assert.equal(after.monsters[0].hp, before[0] - amount);
  assert.equal(after.monsters[1].hp, before[1] - amount);
  assert.equal(after.monsters[2].hp, before[2], "壁の向こう");
});

test("眠り粉: 見えている敵が決まったターン動けず、1 ターンごとに減る", () => {
  const s = withItems(["#########", "#@m.....#", "#.......#", "#.......#", "#########"], ["dust"], { ...ROOM, level: 9 });
  const slept = reduce(s, { type: "use", index: 0 });
  const turns = itemById("dust").turns ?? 0;
  assert.equal(slept.monsters[0].ail.sleep, turns - 1, "使ったターンの敵の番で 1 減る");
  let t = slept;
  for (let i = 0; i < turns - 1; i++) t = reduce(t, { type: "wait" });
  assert.equal(t.player.hp, s.player.hp, "眠っている間は攻撃してこない");
  assert.equal(t.monsters[0].ail.sleep, 0);
  const hit = reduce({ ...slept, player: { ...slept.player, x: slept.monsters[0].x - 1 } }, { type: "attack", dir: "e" });
  assert.ok(hit.events.some((e) => e.kind === "attack"));
  if (hit.monsters[0]) assert.equal(hit.monsters[0].ail.sleep, 0, "打つと起きる（GD 147 章）");
  assert.ok(slept.events.some((e) => e.kind === "effect" && e.effect === "sleep"));
});

test("奮い立ちの香: 決まったターンの間、攻撃が倍率どおりに上がり、切れるとログ", () => {
  const s = withItems(["#####", "#@M.#", "#####"], ["incense"], {});
  const on = reduce(s, { type: "use", index: 0 });
  const item = itemById("incense");
  assert.deepEqual(on.boost, { turns: (item.turns ?? 0) - 1, rate: item.amount });
  assert.equal(boosted(on, 10), 10 * item.amount);
  let t = on;
  for (let i = 0; i < (item.turns ?? 0) - 1; i++) t = reduce(t, { type: "wait" });
  assert.equal(t.boost, null);
  assert.equal(boosted(t, 10), 10);
  assert.ok(t.log.some((l) => l.includes("収まった")));
});

test("奮い立ちの香の間は与えるダメージが増える", () => {
  const s = fromAscii(["#######", "#@m...#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  s.monsters[0].hp = 999;
  s.player.level = 20;
  const plain = reduce(s, { type: "move", dir: "e" });
  const strong = reduce({ ...s, boost: { turns: 5, rate: 1.5 } }, { type: "move", dir: "e" });
  assert.ok(strong.monsters[0].hp < plain.monsters[0].hp);
});

test("跳び札: 同じ階の別の空いた床へ跳ぶ", () => {
  const rooms = [{ x: 1, y: 1, w: 3, h: 3 }, { x: 6, y: 1, w: 3, h: 3 }];
  const s = withItems(["##########", "#@..#....#", "#...#....#", "#...#....#", "##########"], ["leap"], { rooms });
  const after = reduce(s, { type: "use", index: 0 });
  assert.notDeepEqual([after.player.x, after.player.y], [1, 1]);
  assert.equal(after.map.tiles[after.player.y * after.map.width + after.player.x], TILE.floor);
  assert.equal(after.events.filter((e) => e.kind === "effect" && e.effect === "warp").length, 2);
});

test("装備品は use では使えない", () => {
  const s = withItems(["#####", "#@..#", "#####"], ["club"], {});
  assert.equal(reduce(s, { type: "use", index: 0 }), s);
});
