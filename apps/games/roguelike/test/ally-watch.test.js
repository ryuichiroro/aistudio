// 敵が眠っている間も、仲間は補助と移動をする（GD 250 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyTurn } from "../src/core/ai.js";
import { canReach, distance } from "../src/core/body.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const EMPTY = "#..........#";
const WALL = "############";
const ROOM = [{ x: 1, y: 1, w: 10, h: 5 }];

/**
 * 10×5 の部屋。rows は床の 5 行。敵は眠っていて、減らない HP を持つ
 * @param {string[]} rows @param {string[]} [skills] 1 体目の仲間の技 @param {number} [sleep]
 */
function scene(rows, skills = [], sleep = 50) {
  const s = fromAscii([WALL, ...rows, WALL], { rooms: ROOM });
  for (const m of s.monsters) { m.hp = 9999; m.ail.sleep = sleep; }
  if (s.allies[0]) s.allies[0].skills = skills.map((id) => ({ id, cd: 0 }));
  return s;
}
/** 仲間だけを n 回動かし、1 体目の通ったマスを返す @param {GameState} s @param {number} n */
function run(s, n) {
  const path = [];
  for (let i = 0; i < n; i++) {
    s.allies.forEach((a, k) => allyTurn(s, createRng(i * 7 + k + 1), a, k));
    path.push(`${s.allies[0].x},${s.allies[0].y}`);
  }
  return path;
}
const wait = (/** @type {GameState} */ s) => reduce(s, { type: "wait" });

test("5 マス先の眠った敵へ、にじみ毒・つる縛りを持つ仲間が近づいて使う。敵は起きず、毒のほかで HP は減らない", () => {
  for (const [id, ail] of /** @type {const} */ ([["venom", "poison"], ["vines", "bind"]])) {
    const s = scene([EMPTY, EMPTY, "#.M.@..m...#", EMPTY, EMPTY], [id]);
    assert.equal(distance(s.allies[0], s.monsters[0]), 5);
    run(s, 5);
    assert.ok((s.monsters[0].ail[ail] ?? 0) > 0, id);
    assert.equal(s.monsters[0].ail.sleep, 50);
    assert.equal(s.monsters[0].hp, 9999);
    assert.equal(s.allies[0].skills[0].cd > 0, true);
  }
});

test("ターンを通しても、毒のダメージで起きない", () => {
  let s = scene([EMPTY, EMPTY, "#.M.@..m...#", EMPTY, EMPTY], ["venom"]);
  for (let i = 0; i < 6; i++) s = wait(s);
  assert.equal(s.monsters[0].ail.sleep, 44);
  assert.ok(s.monsters[0].hp < 9999, "毒で減る");
  assert.ok(!s.events.some((e) => e.kind === "attack"));
});

test("弱体のスキルも、近づいて使い、敵は起きない", () => {
  const s = scene([EMPTY, EMPTY, "#.M.@..m...#", EMPTY, EMPTY], ["hushbell"]);
  run(s, 5);
  assert.ok((s.monsters[0].buff?.atk ?? 1) < 1);
  assert.equal(s.monsters[0].ail.sleep, 50);
  assert.equal(s.monsters[0].hp, 9999);
});

test("回復の届かない所にいる HP 60% の主人公へ、近づいて回復する。敵が起きていれば 60% では回復しない", () => {
  for (const [asleep, role] of /** @type {const} */ ([[true, "attacker"], [true, "support"], [false, "attacker"]])) {
    const s = scene([EMPTY, EMPTY, "#.M..@...m.#", EMPTY, EMPTY], ["soothe"], asleep ? 50 : 0);
    s.allies[0].role = role;
    const max = playerPower(s).hp;
    s.player.hp = Math.floor(max * 0.6);
    const { hp } = s.player;
    run(s, 3);
    assert.equal(s.player.hp > hp, asleep, `${asleep} ${role}`);
  }
});

test("回復を始める HP は、眠っている間だけ 75%（サポート役は 90%）。起きていれば 50% と 75%", () => {
  for (const [role, rate, asleep, heals] of /** @type {const} */ ([
    ["attacker", 0.7, true, true], ["attacker", 0.8, true, false], ["support", 0.85, true, true], ["support", 0.95, true, false],
    ["attacker", 0.55, false, false], ["attacker", 0.45, false, true], ["support", 0.8, false, false], ["support", 0.7, false, true]])) {
    const s = scene([EMPTY, EMPTY, "#..M@...m..#", EMPTY, EMPTY], ["soothe"], asleep ? 50 : 0);
    s.allies[0].role = role;
    s.player.level = 30;
    const hp = s.player.hp = Math.round(playerPower(s).hp * rate);
    run(s, 1);
    assert.equal(s.player.hp > hp, heals, `${role} ${rate} ${asleep}`);
  }
});

test("状態異常の主人公へ近づいて治す", () => {
  const s = scene([EMPTY, EMPTY, "#M...@...m.#", EMPTY, EMPTY], ["brookchime"]);
  s.allies[0].tactic = "free";
  s.player.ail.bind = 9;
  run(s, 3);
  assert.equal(s.player.ail.bind, 0);
});

test("強化は、主人公にも届く位置で使う（敵が遠いときも、主人公が遠いときも）", () => {
  for (const [row, role] of /** @type {const} */ ([["#...M@...m.#", "attacker"], ["#M..@.m....#", "support"], ["#..@...M.m.#", "support"]])) {
    const s = scene([EMPTY, EMPTY, row, EMPTY, EMPTY], ["rally"]);
    s.allies[0].role = role;
    s.allies[0].tactic = "free";
    run(s, 5);
    assert.ok((s.allies[0].buff?.atk ?? 1) > 1, `使う ${row}`);
    assert.ok((s.player.buff?.atk ?? 1) > 1, `主人公にも ${row}`);
  }
});

test("使う技のない仲間は敵の隣で止まり、行き来しない。敵が起きた次の番に攻撃する", () => {
  const s = scene([EMPTY, "#.M........#", "#.M.@..m...#", "#.M........#", EMPTY]);
  run(s, 6);
  const { player, monsters: [foe] } = s;
  const rest = s.allies.map((a) => `${a.x},${a.y}`);
  assert.ok(s.allies.every((a) => canReach(s.map, a, foe)), rest.join(" "));
  for (let i = 0; i < 10; i++) {
    run(s, 1);
    assert.deepEqual(s.allies.map((a) => `${a.x},${a.y}`), rest);
  }
  assert.equal(foe.hp, 9999);
  assert.equal(player.x, 4);
  foe.ail.sleep = 0;
  s.events = [];
  run(s, 1);
  assert.equal(s.events.filter((e) => e.kind === "attack").length, 3);
});

test("サポート役と遠距離の仲間は、敵から 2 マス以上離れて止まる。「スキルを使わない」仲間は移動だけする", () => {
  for (const [skills, role] of /** @type {const} */ ([[[], "support"], [["thornshot"], "attacker"]])) {
    const s = scene([EMPTY, EMPTY, "#...@.Mm...#", EMPTY, EMPTY], [...skills]);
    s.allies[0].role = role;
    const path = run(s, 12);
    assert.ok(distance(s.allies[0], s.monsters[0]) >= 2, role);
    assert.equal(new Set(path.slice(3)).size, 1, path.join(" "));
  }
  const s = scene([EMPTY, EMPTY, "#.M.@..m...#", EMPTY, EMPTY], ["venom"]);
  s.allies[0].useSkills = false;
  run(s, 8);
  assert.ok(canReach(s.map, s.allies[0], s.monsters[0]));
  assert.equal(s.monsters[0].ail.poison, 0);
});

test("主人公が敵の隣へ行く道と場所が、仲間が何体いても空いている", () => {
  for (const row of ["#MM@M...m..#", "#M.@M.Mm...#", "#..@.MMm...#"]) {
    const s = scene([EMPTY, EMPTY, row, EMPTY, EMPTY]);
    run(s, 10);
    const foe = s.monsters[0];
    const need = distance(s.player, foe) - 1;
    for (let i = 0; i < need; i++) { // 仲間のいないマスだけを通って、いちばん短い歩数で着ける
      const steps = [-1, 0, 1].map((dy) => ({ x: s.player.x + 1, y: s.player.y + dy })).filter((p) => distance(p, foe) === need - i && !s.allies.some((a) => distance(a, p) === 0));
      assert.ok(steps.length > 0, `${row} ${i}`);
      Object.assign(s.player, steps[0]);
      run(s, 1);
    }
    assert.ok(canReach(s.map, s.player, foe));
  }
});

test("敵の隣に行けるマスが 1 つの通路では、仲間はそこへ入らず、入口もふさがない", () => {
  const rows = ["##########", "#.....####", "#.....####", "#@M......m", "#.M...####", "#.....####", "##########"];
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 5, h: 5 }] });
  s.monsters[0].x = 6; // 入口に立っていて、隣に行けるのは (5, 3) だけ
  s.monsters[0].hp = 9999;
  s.monsters[0].ail.sleep = 50;
  s.player.x = 3;
  s.allies[1].skills = [{ id: "venom", cd: 0 }];
  for (let i = 0; i < 12; i++) {
    run(s, 1);
    const at = (/** @type {number} */ x, /** @type {number} */ y) => s.allies.some((a) => a.x === x && a.y === y);
    assert.ok(!at(5, 3) && [2, 3, 4].some((y) => !at(4, y)), JSON.stringify(s.allies.map((a) => [a.x, a.y])));
  }
  assert.ok(s.allies.every((a) => distance(a, s.monsters[0]) === 2), "すぐ後ろで待つ");
});

test("予告された攻撃の範囲には入らない", () => {
  const s = scene([EMPTY, EMPTY, "#.M.@..m...#", EMPTY, EMPTY]);
  const cells = [6, 7, 8].flatMap((x) => [1, 2, 3, 4, 5].map((y) => ({ x, y })));
  s.marks = cells.map((c) => ({ ...c, kind: "web", t: 9 }));
  run(s, 8);
  assert.equal(s.allies[0].x, 5);
});

test("起きている敵がいるとき・ついてきて・撤退中・HP が減った仲間・足止め中は、眠った敵のために動かない", () => {
  /** @param {(s: GameState) => void} change @param {string} [row] */
  const cells = (change, row = "#.M.@..m...#") => {
    const s = scene([EMPTY, EMPTY, row, EMPTY, EMPTY], ["venom"]);
    s.trail = [{ x: 3, y: 3 }];
    change(s);
    run(s, 6);
    return s;
  };
  for (const change of /** @type {((s: GameState) => void)[]} */ ([
    (s) => { s.allies[0].tactic = "follow"; },
    (s) => { s.allies[0].hp = Math.floor(allyPower(s.allies[0]).hp * 0.25); },
    (s) => { s.retreat.turns = 9; },
    (s) => { s.retreat.turns = 9; s.allies[0].tactic = "free"; },
    (s) => { s.allies[0].ail.bind = 9; },
  ])) {
    const s = cells(change);
    assert.equal(s.monsters[0].ail.poison, 0);
    assert.ok(distance(s.allies[0], s.monsters[0]) >= 3);
  }
  const mixed = cells((s) => { s.monsters[1].ail.sleep = 0; s.allies[0].skills = []; }, "#.M.@.mm...#");
  assert.ok(mixed.monsters[1].hp < 9999 && mixed.monsters[0].hp === 9999);
});
