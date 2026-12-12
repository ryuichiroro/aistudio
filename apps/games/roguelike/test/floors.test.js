import { BOSS_CHOICES } from "../src/data/bosses.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { generateDungeon, roomCenter } from "../src/core/dungeon.js";
import { floorScale, monsterStats } from "../src/core/monster.js";
import { stairsSealed } from "../src/core/units.js";
import { roomAt } from "../src/core/vision.js";
import { FLOOR_LAYOUT, layoutFor, TILE } from "../src/data/dungeon.js";
import { FLOORS, FLOOR_SCALE, MIDBOSS } from "../src/data/rules.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** @param {GameState} s */
const stairsOf = (s) => { const i = s.map.tiles.indexOf(TILE.stairs); return { x: i % s.map.width, y: Math.floor(i / s.map.width) }; };

test("階ごとの大きさ・部屋数・アイテム数が表どおりで、深いほど広く部屋が多い", () => {
  for (let floor = 1; floor <= FLOORS.last; floor++) {
    const layout = layoutFor(floor);
    for (let seed = 1; seed <= 20; seed++) {
      const map = generateDungeon(createRng(seed * 31 + floor), layout);
      assert.deepEqual([map.width, map.height], [layout.width, layout.height]);
      assert.ok(map.rooms.length >= layout.roomsMin && map.rooms.length <= layout.roomsMax, `${floor}F seed ${seed}: ${map.rooms.length}`);
      const s = createGame(seed, { startFloor: floor });
      assert.deepEqual([s.map.width, s.map.height], [layout.width, layout.height]);
      assert.ok(s.items.length >= layout.itemsMin && s.items.length <= layout.itemsMax, `${floor}F seed ${seed}: items ${s.items.length}`);
    }
  }
  for (let i = 1; i < FLOOR_LAYOUT.length; i++) {
    const [a, b] = [FLOOR_LAYOUT[i - 1], FLOOR_LAYOUT[i]];
    assert.ok(b.width * b.height >= a.width * a.height && b.roomsMax >= a.roomsMax);
  }
});

test("中ボス: ボス階以外の階段の隣に 1 体。Lv = 階 + levelBonus、能力値は階層の倍率 × statScale、色違いにならない", () => {
  for (let floor = 1; floor < FLOORS.last; floor++) {
    for (let seed = 1; seed <= 15; seed++) {
      const s = createGame(seed, { startFloor: floor });
      const mids = s.monsters.filter((m) => m.home !== null);
      assert.equal(mids.length, 1, `${floor}F seed ${seed}`);
      const m = mids[0];
      assert.equal(chebyshev(m, stairsOf(s)), 1);
      assert.equal(m.level, floor + MIDBOSS.levelBonus);
      assert.equal(m.shiny, false);
      const plain = monsterStats({ ...m, scale: 1 });
      assert.ok(Math.abs(m.scale - floorScale(floor) * MIDBOSS.statScale) < 1e-9);
      assert.equal(monsterStats(m).atk, Math.floor(plain.atk * m.scale));
      assert.ok(stairsSealed(s));
    }
  }
  assert.equal(createGame(3, { startFloor: FLOORS.last }).monsters.filter((m) => m.home !== null).length, 0);
});

test("中ボスがいる間は降りられず（ターンを使わずログ）、倒すと落とし物を残して降りられる", () => {
  const s0 = createGame(13);
  const s = { ...s0, player: { ...s0.player, ...stairsOf(s0) } };
  const sealed = reduce(s, { type: "descend" });
  assert.equal(sealed.floor, 1);
  assert.equal(sealed.turn, s.turn);
  assert.match(sealed.log.at(-1) ?? "", /封印/);

  const mid = /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => m.home));
  const dir = /** @type {const} */ (["n", "ne", "e", "se", "s", "sw", "w", "nw"]).find((d) => {
    const v = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] }[d];
    return s.player.x + v[0] === mid.x && s.player.y + v[1] === mid.y;
  });
  assert.ok(dir);
  let after = s;
  for (let r = 1; stairsSealed(after) && r < 300; r++) {
    const t = { ...s, rngState: r, monsters: s.monsters.map((m) => (m.home ? { ...m, hp: 1 } : m)) };
    after = reduce(t, { type: "move", dir });
  }
  assert.equal(stairsSealed(after), false);
  assert.equal(after.offer, null, "中ボスは仲間にならない");
  const drops = after.items.filter((it) => UNIQUE_MIDBOSSES.some((u) => u.drops.some((d) => d.id === it.kind)) && !s.items.some((o) => o.x === it.x && o.y === it.y));
  assert.ok(drops.length >= 1, "落とし物");
  assert.match(after.log.join(""), /落とした/);
  const down = reduce({ ...settle(after), offer: null, stairsPrompt: false }, { type: "descend" });
  assert.equal(down.floor, 2);
});

test("中ボスは持ち場から leash マスより離れない", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 12, h: 3 }] };
  let s = fromAscii(["##############", "#@...........#", "#.........m>.#", "#............#", "##############"], { ...room, level: 3 });
  s.monsters[0].home = { x: 10, y: 2 };
  for (let i = 0; i < 12; i++) {
    s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
    assert.ok(chebyshev(s.monsters[0], { x: 10, y: 2 }) <= MIDBOSS.leash);
  }
});

test("階層の倍率: 敵の能力値 × 表の値、切り捨て。深いほど高い。仲間になったら外れる", () => {
  assert.equal(floorScale(1), 1);
  assert.equal(FLOOR_SCALE.length, FLOORS.last);
  for (let f = 2; f <= FLOORS.last; f++) assert.ok(floorScale(f) === FLOOR_SCALE[f - 1] && floorScale(f) > floorScale(f - 1));
  const s = createGame(11, { startFloor: 4 });
  const m = s.monsters.find((x) => x.home === null && x.by === undefined);
  assert.ok(m);
  assert.ok(Math.abs(m.scale - floorScale(4)) < 1e-9);
  const plain = monsterStats({ ...m, scale: 1 });
  assert.equal(monsterStats(m).hp, Math.floor(plain.hp * floorScale(4)));
  assert.equal(m.hp, monsterStats(m).hp);
});

test("5F のボスは開始の部屋からいちばん遠い部屋にいる", () => {
  for (let seed = 1; seed <= 15; seed++) {
    const s = createGame(seed, { startFloor: FLOORS.last });
    const boss = s.monsters.find((m) => BOSS_CHOICES.includes(m.species));
    const start = roomAt(s.map, s.player);
    assert.ok(boss && start && s.bossRoom);
    const d = chebyshev(roomCenter(s.bossRoom), roomCenter(start));
    for (const r of s.map.rooms) assert.ok(chebyshev(roomCenter(r), roomCenter(start)) <= d, `seed ${seed}`);
  }
});

test("5F のボスはボス部屋から出ない（徘徊しない）。部屋に入った相手には近づいて戦う", () => {
  for (let seed = 1; seed <= 8; seed++) {
    let s = createGame(seed, { startFloor: FLOORS.last });
    const r = /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);
    const inRoom = (/** @type {{ x: number, y: number }} */ p) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
    for (let t = 0; t < 150; t++) {
      s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999, satiety: 100 } };
      const boss = s.monsters.find((m) => BOSS_CHOICES.includes(m.species));
      assert.ok(boss, `seed ${seed}: ボスがいる`);
      assert.ok(inRoom(boss), `seed ${seed} ${t} ターン目: ボスが部屋の外 (${boss.x},${boss.y})`);
    }
  }
  const near = createGame(4, { startFloor: FLOORS.last, startLevel: 12, nearBoss: true });
  const boss = /** @type {import("../src/core/monster.js").Monster} */ (near.monsters.find((m) => BOSS_CHOICES.includes(m.species)));
  const before = chebyshev(boss, near.player);
  let s = near;
  for (let t = 0; t < 6; t++) s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
  const after = s.monsters.find((m) => BOSS_CHOICES.includes(m.species));
  assert.ok(after && (chebyshev(after, s.player) < before || s.events.some((e) => e.kind === "attack" && e.attacker === after.id) || chebyshev(after, s.player) === 1), "近づくか戦う");
});
