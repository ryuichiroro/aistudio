// ボスの部屋に雑魚を湧かせない（GD 153 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { spawnMonsters } from "../src/core/monster.js";
import { createGame } from "../src/core/reduce.js";
import { roamRooms } from "../src/core/vision.js";
import { FLOORS } from "../src/data/rules.js";

/** @param {import("../src/core/dungeon.js").Room} r @param {{ x: number, y: number }} p */
const inside = (r, p) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

test("中ボスの部屋と大ボスの部屋には、初めからもあとからも雑魚が出ない", () => {
  let rooms = 0;
  for (let seed = 1; seed <= 60; seed++) for (const floor of [1, 3, FLOORS.last]) {
    const s = createGame(seed, { startFloor: floor });
    const lair = s.midRoom ?? s.bossRoom;
    if (!lair) continue;
    rooms += 1;
    const boss = s.monsters.find((m) => inside(lair, m));
    assert.deepEqual(s.monsters.filter((m) => inside(lair, m) && m !== boss), [], `seed ${seed} ${floor}F`);
    assert.ok(!roamRooms(s).some((r) => r.x === lair.x && r.y === lair.y));
    const rng = createRng(seed);
    for (let i = 0; i < 20; i++) for (const m of spawnMonsters(rng, s, 3)) assert.ok(!inside(lair, m), `seed ${seed} ${floor}F あとから`);
  }
  assert.ok(rooms > 100);
});

test("ボスの部屋しかなければ、そこも使う", () => {
  const s = createGame(1);
  const only = s.map.rooms[0];
  assert.deepEqual(roamRooms({ map: { ...s.map, rooms: [only] }, midRoom: only }), [only]);
});
