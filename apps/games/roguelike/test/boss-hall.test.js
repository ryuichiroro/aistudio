// 大ボスの大部屋（GD 100 章）: 入口は 1 つ、まっすぐな道の先、真ん中にボス。主人公が外にいる間は入口をふさがない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { distance } from "../src/core/body.js";
import { roomCenter } from "../src/core/dungeon.js";
import { isWalkable } from "../src/core/map.js";
import { doorways } from "../src/core/midboss-place.js";
import { roomAt } from "../src/core/vision.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { BOSS_HALL } from "../src/data/dungeon.js";
import { bossBar } from "../src/ui/foe-hp.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const bossOf = (/** @type {GameState} */ s) => /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => speciesById(m.species).boss));
const hallOf = (/** @type {GameState} */ s) => /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);

test("入口は 1 つだけで、まっすぐな 1 マス幅の道につながる。ボスは真ん中、始まりは離れた部屋", () => {
  const sides = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const s = createGame(seed, { startFloor: FLOORS.last });
    const hall = hallOf(s);
    assert.deepEqual([hall.w, hall.h], [BOSS_HALL.w, BOSS_HALL.h]);
    const doors = doorways(s.map, hall);
    assert.equal(doors.length, 1, `seed ${seed}`);
    const side = doors[0].x < hall.x ? -1 : 1;
    sides.add(side);
    for (let i = 0; i < BOSS_HALL.path - 1; i++) {
      const p = { x: doors[0].x + side * i, y: doors[0].y };
      assert.ok(isWalkable(s.map, p) && !isWalkable(s.map, { ...p, y: p.y - 1 }) && !isWalkable(s.map, { ...p, y: p.y + 1 }), `seed ${seed}: 道 ${i}`);
    }
    const c = roomCenter(hall);
    const boss = bossOf(s);
    assert.deepEqual([boss.x, boss.y, boss.size], [c.x, c.y, 2], `seed ${seed}`);
    assert.ok(distance(s.player, hall) > BOSS_HALL.path && !roomAt({ ...s.map, rooms: [hall] }, s.player));
    assert.ok(!("hall" in s.map));
  }
  assert.equal(sides.size, 2, "左右どちらの端にもできる");
});

test("4 体とも、主人公が外にいる間は真ん中で待つ。出会ったあとや傷ついたあとに外へ出ても、入口をふさぎ続けない", () => {
  for (const id of BOSS_CHOICES) {
    const start = createGame(3, { startFloor: FLOORS.last, boss: id, nearBoss: true, startLevel: 18 });
    const hall = hallOf(start);
    const [door] = doorways(start.map, hall);
    const alone = { ...start, monsters: [bossOf(start)] };
    const keep = (/** @type {GameState} */ s) => ({ ...s, offer: null, levelChoice: null, player: { ...start.player, hp: 999, satiety: 100 } });
    let s = /** @type {GameState} */ (keep(alone));
    for (let t = 0; t < 12; t++) s = keep(reduce(s, { type: "wait" }));
    assert.deepEqual([bossOf(s).x, bossOf(s).y], [roomCenter(hall).x, roomCenter(hall).y], `${id}: 出会う前は待つ`);
    const inside = door.x < hall.x ? hall.x : hall.x + hall.w - 2; // 入口のすぐ内側に立ちふさがっている
    s = { ...s, bossMet: true, monsters: [{ ...bossOf(s), x: inside, y: door.y, hp: bossOf(s).hp - 5 }] };
    let blocked = 0;
    for (let t = 0; t < 40; t++) {
      s = keep(reduce(s, { type: "wait" }));
      if (t >= 5 && distance(bossOf(s), door) <= 1) blocked++;
    }
    assert.equal(blocked, 0, `${id}: 入口をふさいでいたターン`);
  }
});

test("暗闇のボスの燭台は、大部屋でも 4 つとも互いに近い", () => {
  const s = createGame(5, { startFloor: FLOORS.last, boss: "sumikui" });
  assert.equal(s.candles.length, 4);
  for (const a of s.candles) for (const b of s.candles) assert.ok(distance(a, b) <= 7);
  assert.ok(s.candles.every((c) => distance(bossOf(s), c) >= 1), "ボスと重ならない");
});

test("ノクスミ: 出る数字は実際のダメージ（ふだんは 35%、守りが固い間は 0）。固い間は灯りを消さず、バーに解き方が出る（GD 101 章）", () => {
  const start = createGame(5, { startFloor: FLOORS.last, boss: "sumikui", nearBoss: true, startLevel: 18 });
  const boss = { ...bossOf(start), sleep: 99, metTurn: 1 };
  const base = { ...start, bossMet: true, monsters: [boss], player: { ...start.player, x: boss.x - 1, y: boss.y, hp: 999 } };
  const strike = (/** @type {GameState} */ s) => {
    for (let rngState = 1; ; rngState++) {
      const next = reduce({ ...s, rngState }, { type: "attack", dir: "e" });
      const e = next.events.find((x) => x.kind === "attack" && x.attacker === "player");
      if (e?.kind === "attack" && e.hit) return { next, damage: e.damage };
    }
  };
  const dim = strike(base);
  assert.ok(dim.damage > 0);
  assert.equal(bossOf(dim.next).hp, boss.hp - dim.damage, "バーの減りと同じ");
  const locked = { ...base, monsters: [{ ...boss, locked: true }], candles: base.candles.map((c, i) => ({ ...c, lit: i < 2 })) };
  const none = strike(locked);
  assert.equal(none.damage, 0);
  assert.equal(bossOf(none.next).hp, boss.hp);
  assert.match(bossBar(locked)?.name ?? "", /燭台.*2\/4/);
  let s = /** @type {GameState} */ ({ ...locked, monsters: [{ ...boss, sleep: 0, locked: true }] });
  for (let t = 0; t < 30; t++) s = { ...reduce(s, { type: "wait" }), player: { ...base.player } };
  assert.equal(s.candles.filter((c) => c.lit).length, 2, "灯りを消さない");
});
