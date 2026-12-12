import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { doorways, findSpot, roomDistance, walkDistances } from "../src/core/midboss-place.js";
import { cellsOf, distance } from "../src/core/body.js";
import { BIG_SIZE, MIDBOSS_PLACE } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii } from "./helpers.js";

test("中ボスは階段の部屋に置き、入口から doorDistance 以上・壁から wallMargin 以上離れる。階段の部屋はスタートから遠い（多数のシード）", () => {
  let farthest = 0;
  let total = 0;
  for (let seed = 1; seed <= 120; seed++) {
    for (const floor of [1, 3]) {
      const s = createGame(seed, { startFloor: floor });
      const boss = s.monsters.find((m) => m.home);
      const room = s.midRoom;
      assert.ok(boss && room, `シード ${seed} ${floor}F: 中ボスと部屋`);
      const m = MIDBOSS_PLACE.wallMargin;
      const body = { x: boss.x, y: boss.y, size: BIG_SIZE }; // 化けているものも、4 マスになれる場所に置く
      assert.ok(cellsOf(body).every((c) => c.x >= room.x + m && c.x <= room.x + room.w - 1 - m && c.y >= room.y + m && c.y <= room.y + room.h - 1 - m), `シード ${seed}: 壁から離れる`);
      const doors = doorways(s.map, room);
      assert.ok(doors.length > 0);
      assert.ok(doors.every((d) => distance(d, body) >= MIDBOSS_PLACE.doorDistance), `シード ${seed}: 入口から離れる`);
      const stairs = s.map.tiles.indexOf(TILE.stairs);
      const sp = { x: stairs % s.map.width, y: Math.floor(stairs / s.map.width) };
      assert.equal(distance(sp, body), 1, "中ボスは階段の隣（手前）");
      assert.ok(sp.x >= room.x && sp.x < room.x + room.w && sp.y >= room.y && sp.y < room.y + room.h, "階段は同じ部屋");
      const nearestDoor = (/** @type {import("../src/core/body.js").Body} */ p) => Math.min(...doors.map((d) => distance(d, p)));
      assert.ok(nearestDoor(sp) >= nearestDoor(body), "階段は中ボスより奥");
      const dist = walkDistances(s.map, s.player);
      const others = s.map.rooms.map((r) => roomDistance(dist, s.map, r));
      const mine = roomDistance(dist, s.map, room);
      assert.ok(mine > 0, "スタートの部屋ではない");
      total += 1;
      if (mine === Math.max(...others)) farthest += 1;
    }
  }
  assert.ok(farthest / total >= 0.9, `いちばん遠い部屋の割合 ${farthest}/${total}`);
});

test("置けない小さな部屋は findSpot が null（このとき部屋を広げる）", () => {
  const s = fromAscii(["#######", "#.....#", "#.....#", "#.....#", "###.###"], { rooms: [{ x: 1, y: 1, w: 5, h: 3 }] });
  assert.equal(findSpot(s.map, s.map.rooms[0]), null);
});

test("予兆: 中ボスの部屋まで道のりで omenDistance 以内に入ると 1 回だけログが出て、印が付く", () => {
  const rows = ["##################", "#@...............#", "##############.###", "#..............#.#", "#................#", "#..............#.#", "##################"];
  let s = fromAscii(rows, { rooms: [{ x: 1, y: 3, w: 14, h: 3 }] });
  s.midRoom = { ...s.map.rooms[0] };
  s.monsters = [{ id: 90, species: "mokori", x: 3, y: 4, level: 1, hp: 999, ivs: { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }, shiny: false, goal: null, sleep: 0, scale: 1, home: { x: 3, y: 4 }, skills: [], ail: { sleep: 0, poison: 0, bind: 0 }, buff: null }];
  const dist = (/** @type {import("../src/core/reduce.js").GameState} */ st) => roomDistance(walkDistances(st.map, st.player), st.map, /** @type {any} */ (st.midRoom));
  let count = 0;
  for (let i = 0; i < 16 && s.status === "playing"; i++) {
    const before = s.omen;
    s = reduce(s, { type: "move", dir: "e" });
    if (!before && s.omen) {
      count += 1;
      assert.ok(dist(s) <= MIDBOSS_PLACE.omenDistance, `出たときの道のり ${dist(s)}`);
      assert.ok(dist(s) >= MIDBOSS_PLACE.omenDistance - 1, "近づいてすぐに出る");
    }
  }
  assert.equal(count, 1);
  assert.equal(s.log.filter((l) => l === "強い気配がする……").length, 1);
});

test("猶予: 中ボスは相手に気づいた最初のターンは動かず「！」の事実を出し、次のターンから動く", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 8, h: 1 }] };
  let s = fromAscii(["##########", "#@.......#", "##########"], room);
  s.monsters = [{ id: 90, species: "mokori", x: 4, y: 1, level: 1, hp: 999, ivs: { hp: 0, atk: 0, def: 0, spd: 0, luk: 0 }, shiny: false, goal: null, sleep: 0, scale: 1, home: { x: 4, y: 1 }, skills: [], ail: { sleep: 0, poison: 0, bind: 0 }, buff: null }];
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].x, 4, "最初のターンは動かない");
  assert.ok(s.events.some((e) => e.kind === "notice" && e.id === 90));
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].x, 3, "次のターンは近づく");
  assert.ok(!s.events.some((e) => e.kind === "notice"), "「！」は 1 回だけ");
});
