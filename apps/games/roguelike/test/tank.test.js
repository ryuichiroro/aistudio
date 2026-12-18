import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyTurn } from "../src/core/ai.js";
import { canReach, distance } from "../src/core/body.js";
import { reduce } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

/** @param {string[]} rows @param {boolean} [room] */
function battle(rows, room = false) {
  const state = fromAscii(rows, { rooms: room ? [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] : [] });
  for (const a of state.allies) a.role = a.species === "mokori" ? "tank" : "attacker";
  return state;
}

/** @param {ReturnType<typeof battle>} s @param {number} [index] */
function act(s, index = 0) {
  return allyTurn(s, createRng(3), s.allies[index], index);
}

test("タンクは部屋で味方を回り込み、味方と敵の間で攻撃する", () => {
  const s = battle(["########", "#......#", "#M@U.m.#", "#......#", "########"], true);
  const [tank, back] = s.allies;
  const [enemy] = s.monsters;
  const before = distance(tank, enemy);
  assert.equal(act(s), "moved");
  assert.ok(distance(tank, enemy) < before);
  assert.notEqual(tank.y, back.y);
  act(s);
  act(s);
  assert.ok(canReach(s.map, tank, enemy));
  assert.equal(tank.x, 4);
  assert.equal(act(s), "acted");
  assert.equal(s.tankSwapTurn, undefined);
});

test("前が空いていれば交換より通常移動。戦闘後は主人公へ戻る", () => {
  const s = battle(["#######", "#.....#", "#@MUm.#", "#.....#", "#######"], true);
  assert.equal(act(s), "moved");
  assert.equal(s.tankSwapTurn, undefined);
  assert.equal(s.allies[1].x, 3);
  const tank = s.allies[0];
  assert.ok(canReach(s.map, tank, s.monsters[0]));
  s.monsters = [];
  act(s);
  assert.equal(distance(tank, s.player), 1);
});

test("一本道ではタンクの行動で交換し、後衛は元の回数だけ援護する", () => {
  const s = battle(["######", "#@MUm#", "######"]);
  const [tank, back] = s.allies;
  back.role = "support";
  const next = reduce(s, { type: "wait" });
  assert.deepEqual(next.allies.map(a => a.x), [3, 2]);
  assert.deepEqual(s.allies.map(a => a.x), [2, 3]);
  assert.equal(next.tankSwapTurn, s.turn);
  const attackers = next.events.flatMap(e => e.kind === "attack" ? [e.attacker] : []);
  assert.equal(attackers.filter(id => id === back.id).length, 1);
  assert.ok(!attackers.includes(tank.id));
  assert.equal(act(next), "acted");
  assert.deepEqual(next.allies.map(a => a.x), [3, 2]);
});

test("移動先が埋まっていれば回復役、射撃役、近接役の順に保護する", () => {
  for (const role of ["support", "ranged", "melee"]) {
    const s = battle(["######", "###K##", "#@MUm#", "###H##", "######"], true);
    // 斜めの角を開け、敵の左隣の列だけを交換先にする。
    const open = battle(["######", "#..K.#", "#@MUm#", "#..H.#", "######"], true);
    const [melee, tank, healer, shot] = open.allies;
    if (role === "support") healer.role = "support";
    if (role !== "melee") shot.skills = [{ id: "sparks", cd: 1 }];
    const saved = role === "support" ? healer : role === "ranged" ? shot : melee;
    assert.equal(act(open, 1), "moved");
    assert.equal(open.tankSwapTurn, 0);
    assert.deepEqual([saved.x, saved.y], [2, 2]);
    assert.equal(tank.x, 3);
    assert.equal(act(s, 1), "moved");
    assert.equal(s.allies[2].x, 2, "壁の角を抜けて交換しない");
  }
});

test("主人公とは入れ替わらず援護し、敵とも入れ替わらない", () => {
  for (const row of ["#M@m#", "#@Mm#"]) {
    const s = battle(["#####", row, "#####"]);
    const x = s.allies[0].x;
    assert.equal(act(s), "acted");
    assert.equal(s.allies[0].x, x);
    assert.equal(s.tankSwapTurn, undefined);
  }
});

test("複数タンクでも同じターンと翌ターンは再交換しない", () => {
  const s = battle(["#########", "#mUM@MUm#", "#########"]);
  assert.equal(act(s, 1), "moved");
  assert.equal(s.tankSwapTurn, 0);
  for (const turn of [0, 1]) {
    s.turn = turn;
    act(s, 2);
    assert.deepEqual(s.allies.map(a => a.x), [3, 2, 5, 6]);
  }
  s.turn++;
  assert.equal(act(s, 2), "moved");
  assert.equal(s.allies[2].x, 6);
});

test("別の敵に近づく交換、足止め中の交換、危険な床への交換はしない", () => {
  for (const kind of ["enemy", "bind", "web"]) {
    const s = battle(["########", "#m@MUm.#", "########"]);
    if (kind !== "enemy") s.monsters.shift();
    if (kind === "bind") s.allies[1].ail.bind = 1;
    if (kind === "web") s.marks = [{ kind: "web", x: 3, y: 1, t: 0 }];
    act(s);
    assert.equal(s.tankSwapTurn, undefined);
  }
});

test("主人公と隣接した敵を優先し、遠い敵を追わない", () => {
  const s = battle(["######", "#mMm@#", "######"], true);
  act(s);
  assert.ok(s.events.some(e => e.kind === "attack" && e.target === s.monsters[1].id));
  const far = battle(["###########", "#@M......m#", "###########"], true);
  act(far);
  assert.equal(far.allies[0].x, 2);
});

test("通路で使える射撃と負傷者の回復は交換より優先する", () => {
  for (const id of ["sparks", "soothe"]) {
    const s = battle(["######", "#@MUm#", "######"]);
    const [tank, back] = s.allies;
    tank.skills = [{ id, cd: 0 }];
    if (id === "soothe") back.hp = 1;
    assert.equal(act(s), "acted");
    assert.ok(s.events.some(e => e.kind === "skill" && e.skill === id));
    assert.equal(s.tankSwapTurn, undefined);
  }
});

test("先に行動済みの仲間を交換しても追加行動は発生しない", () => {
  // 同距離で後衛から動くよう主人公を隣の行へ置く。
  const room = battle(["######", "#mUM.#", "##@###", "######"]);
  const [back, tank] = room.allies;
  const next = reduce(room, { type: "wait" });
  assert.equal(next.tankSwapTurn, 0);
  const hits = next.events.flatMap(e => e.kind === "attack" ? [e.attacker] : []);
  assert.equal(hits.filter(id => id === back.id).length, 1);
  assert.ok(!hits.includes(tank.id));
});
