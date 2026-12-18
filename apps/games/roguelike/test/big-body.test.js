// 大物の体の大きさ（GD 51 章）: 敵の中ボス・大ボス・ぬしは 4 マスを占め、壁にもほかの駒にも重ならない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { around, bearing, canReach, cellsOf, centerOf, contact, distance, sizeOf } from "../src/core/body.js";
import { allyFromOffer } from "../src/core/allies.js";
import { attackDir, directionsToward, visibleMonsterAt } from "../src/core/command.js";
import { createBoss, createMidBoss, createMonster } from "../src/core/monster.js";
import { makeNushi } from "../src/core/nushi.js";
import { isWalkable } from "../src/core/map.js";
import { enlarge, isOccupied } from "../src/core/units.js";
import { reveal } from "../src/core/midboss-guard.js";
import { heroSkillTargets } from "../src/core/hero-skills.js";
import { walkStep } from "../src/core/walk.js";
import { speciesById } from "../src/data/monsters.js";
import { BIG_SIZE, FLOORS } from "../src/data/rules.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { decide } from "../scripts/bot.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */

const HALL = ["############", "#@.........#", "#..........#", "#..........#", "#..........#", "#..........#", "############"];
const ROOM = { rooms: [{ x: 1, y: 1, w: 10, h: 5 }] };

/** 大物が 1 体いる広間 @param {number} x @param {number} y @param {string} [species] */
function hall(x, y, species = UNIQUE_MIDBOSSES[0].species) {
  const s = fromAscii(HALL, ROOM);
  const m = createMidBoss(createRng(3), { id: 50, species, floor: 2, x, y });
  s.monsters = [m];
  s.nextId = 60;
  enlarge(s, m);
  return { s, m };
}

/** だれも壁やほかの駒に重なっていないか @param {GameState} s @param {string} label */
function checkBodies(s, label) {
  /** @type {Set<string>} */
  const used = new Set();
  for (const u of [s.player, ...s.allies, ...s.monsters]) for (const c of cellsOf(u)) {
    const name = "species" in u ? u.species : "主人公";
    assert.ok(isWalkable(s.map, c), `${label}: ${name} が通れないマスに重なる`);
    assert.ok(!used.has(`${c.x},${c.y}`), `${label}: ${name} がほかの駒に重なる`);
    used.add(`${c.x},${c.y}`);
  }
}

test("体の計算: 占めるマス・距離・向き・真ん中・隣の置き場所", () => {
  const big = { x: 4, y: 2, size: 2 };
  assert.deepEqual(cellsOf(big), [{ x: 4, y: 2 }, { x: 5, y: 2 }, { x: 4, y: 3 }, { x: 5, y: 3 }]);
  assert.equal(distance({ x: 6, y: 3 }, big), 1);
  assert.equal(distance({ x: 7, y: 3 }, big), 2);
  assert.equal(distance(big, { x: 5, y: 3 }), 0);
  assert.equal(distance(big, { x: 1, y: 2, size: 2 }), 2);
  assert.deepEqual(bearing(big, { x: 9, y: 3 }), { x: 1, y: 0 });
  assert.deepEqual(contact({ x: 8, y: 9 }, big).to, { x: 5, y: 3 });
  assert.deepEqual(centerOf(big), { x: 4.5, y: 2.5 });
  for (const [n, size, count] of [[1, 1, 8], [1, 2, 12], [2, 1, 12], [2, 2, 16]]) {
    const b = { x: 5, y: 5, size: n };
    const spots = around(b, size);
    assert.equal(spots.length, count);
    assert.ok(spots.every((p) => distance({ ...p, size }, b) === 1));
  }
});

test("中ボスと大ボスは 4 マスで現れ、壁にもほかの駒にも重ならない（化けている中ボスは 1 マス）", () => {
  for (let seed = 1; seed <= 60; seed++) for (const floor of [1, 2, 3, 4, FLOORS.last]) {
    const s = createGame(seed, { startFloor: floor });
    checkBodies(s, `シード ${seed} ${floor}F`);
    for (const m of s.monsters.filter((u) => u.home || u.shade || u.nushi || speciesById(u.species).boss)) {
      assert.equal(sizeOf(m), m.disguised || (m.nushi && m.cramped) ? 1 : BIG_SIZE, `シード ${seed} ${floor}F: ${m.species}`);
    }
  }
});

test("どの中ボス・大ボスと遊んでも、途中でだれも重ならない。ぬしも 4 マス", () => {
  const starts = [
    ...UNIQUE_MIDBOSSES.map((u) => ({ startFloor: u.floors.min, startLevel: 12, midboss: u.species })),
    ...BOSS_CHOICES.map((boss) => ({ startFloor: FLOORS.last, startLevel: 12, nearBoss: true, boss })),
  ];
  for (const start of starts) {
    const seed = 1;
    let s = createGame(seed, start);
    s = { ...s, nushiScale: 30 };
    for (let i = 0; i < 120 && s.status === "playing"; i++) {
      const next = reduce(s, decide(s));
      s = next === s ? reduce(s, { type: "wait" }) : next;
      s = { ...s, player: { ...s.player, hp: Math.max(s.player.hp, 60), satiety: 100 } };
      checkBodies(s, `${JSON.stringify(start)} シード ${seed} ターン ${s.turn}`);
      for (const m of s.monsters) if (m.nushi) assert.ok(sizeOf(m) === BIG_SIZE || m.cramped);
    }
  }
});

test("4 マスのどこでも: 中に入れない・攻撃が当たる・クリックで選べる・歩いて近づける・まっすぐのスキルが届く", () => {
  const { s, m } = hall(4, 2);
  assert.deepEqual([m.x, m.y, sizeOf(m)], [4, 2, BIG_SIZE]);
  for (const c of cellsOf(m)) {
    assert.equal(visibleMonsterAt(s, c), m);
    assert.ok(isOccupied(s, c));
  }
  Object.assign(s.player, { x: 6, y: 3 });
  assert.equal(reduce(s, { type: "move", dir: "w", bump: false }), s, "体の中へは歩けない");
  assert.equal(attackDir(s, m.id), "w");
  const hit = reduce(s, { type: "attack", id: m.id });
  const e = hit.events.find((x) => x.kind === "attack" && x.attacker === "player");
  assert.ok(e && e.kind === "attack" && e.to.x === 5 && e.to.y === 3, "いちばん近いマスに当たる");
  Object.assign(s.player, { x: 10, y: 3 });
  s.seen = s.map.tiles.map(() => 1);
  assert.ok(directionsToward(s.player, m).includes("w"));
  assert.match(walkStep(s, { goal: { x: m.x, y: m.y }, target: m.id }) ?? "", /w/);
  s.player.skills = [{ id: "shadebolt", cd: 0 }];
  Object.assign(s.player, { x: 8, y: 3 });
  assert.deepEqual(heroSkillTargets(s, 0, "w"), [m]);
});

test("大物は体ごと近づき、届く所から攻撃する。通路には入らない", () => {
  const { s, m } = hall(8, 4);
  m.home = null;
  m.nushi = true;
  let t = s;
  for (let i = 0; i < 12 && !canReach(t.map, t.monsters[0], t.player); i++) {
    t = { ...reduce(t, { type: "wait" }), player: { ...t.player, hp: 999 } };
    checkBodies(t, `ターン ${i}`);
  }
  assert.ok(canReach(t.map, t.monsters[0], t.player), "隣まで来る");
  const rows = ["##########", "#....#####", "#.......@#", "#....#####", "##########"];
  let c = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 4, h: 3 }] });
  const n = createMonster(createRng(5), { id: 9, species: "mokori", level: 1, x: 1, y: 1 });
  makeNushi(n, 0);
  c.monsters = [n];
  assert.ok(enlarge(c, n));
  for (let i = 0; i < 10; i++) {
    c = { ...reduce(c, { type: "wait" }), player: { ...c.player, hp: 999 } };
    checkBodies(c, `通路 ${i}`);
    assert.ok(c.monsters[0].x <= 3, "部屋の中にいる");
  }
});

test("囲まれて正体を現しても、まわりを押しのけて 4 マスになる。重ならず、はさまれた仲間だけが動くなら主人公は動かない", () => {
  for (const ring of [[[-1, 0], [1, 0]], [[0, -1], [0, 1]], [[-1, -1], [1, 1], [1, -1], [-1, 1]]]) {
    const { s, m } = hall(4, 2);
    Object.assign(m, { size: undefined, disguised: true });
    const [hero, ...friends] = ring.map(([x, y]) => ({ x: m.x + x, y: m.y + y }));
    Object.assign(s.player, hero);
    s.allies = friends.map((p, i) => /** @type {any} */ ({ ...createMidBoss(createRng(3), { id: 80 + i, species: m.species, floor: 1, ...p }), size: undefined, home: null, scale: 1, equipment: {} }));
    reveal(s, m);
    assert.equal(sizeOf(m), BIG_SIZE, JSON.stringify(ring));
    assert.equal(m.cramped, undefined);
    checkBodies(s, JSON.stringify(ring));
    if (ring.length === 2) assert.deepEqual([s.player.x, s.player.y], [hero.x, hero.y]);
  }
});

test("化けた中ボスは正体を現すと 4 マス。狭ければ 1 マスのまま、空いたら広がる", () => {
  const { s, m } = hall(4, 2);
  Object.assign(m, { size: undefined, disguised: true });
  reveal(s, m);
  assert.equal(sizeOf(m), BIG_SIZE);
  const tight = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  const t = createMidBoss(createRng(3), { id: 50, species: m.species, floor: 2, x: 3, y: 1 });
  tight.monsters = [t];
  assert.equal(enlarge(tight, t), false);
  assert.equal(sizeOf(t), 1);
  assert.equal(t.cramped, true);
  const open = hall(4, 2);
  Object.assign(open.m, { size: undefined, cramped: true });
  const next = reduce(open.s, { type: "wait" });
  assert.equal(sizeOf(next.monsters[0]), BIG_SIZE);
  assert.equal(next.monsters[0].cramped, undefined);
});

test("仲間にした大物は 1 マス", () => {
  const { s, m } = hall(4, 2);
  const ally = allyFromOffer(s, { species: m.species, level: 3, ivs: m.ivs, shiny: false, x: 4, y: 2, skills: [] });
  assert.equal(sizeOf(ally), 1);
});

test("関門で固まった大ボスは、主人公が部屋の外にいる間は入口をあけて待つ", () => {
  const rows = ["###########", "#.........#", "#.........#", "#.........#", "#.........#", "#####.#####", "#####@#####", "#####.#####", "###########"];
  for (const species of BOSS_CHOICES) {
    let s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 9, h: 4 }] });
    s.player.y = 5;
    const boss = createBoss({ id: 50, species, x: 5, y: 3 });
    s = { ...s, floor: FLOORS.last, bossMet: true, bossRoom: { x: 1, y: 1, w: 9, h: 4 }, monsters: [{ ...boss, size: BIG_SIZE, locked: true }] };
    for (let i = 0; i < 4; i++) s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
    assert.ok(distance(s.monsters[0], { x: 5, y: 5 }) > 1, species);
    const inside = reduce(s, { type: "move", dir: "n", bump: false });
    assert.equal(inside.player.y, 4, species);
  }
});
