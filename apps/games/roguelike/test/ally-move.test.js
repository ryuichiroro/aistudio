import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { supportTarget } from "../src/core/ally-support.js";
import { allyTurn } from "../src/core/ai.js";
import { allyAttack } from "../src/core/actions.js";
import { ALLY_MOVE } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

const ROOM = { rooms: [{ x: 1, y: 1, w: 9, h: 3 }] };

/**
 * 部屋の中で主人公が東隣の硬い敵と向き合い、仲間は主人公の西 3 マス（主人公から 3 マス、敵からは 4 マス）にいる。
 * @returns {GameState}
 */
function standoff() {
  const s = fromAscii(["###########", "#.........#", "#M..@k....#", "#.........#", "###########"], ROOM);
  s.monsters[0] = { ...s.monsters[0], level: 30, hp: 999 };
  s.player = { ...s.player, hp: 999 };
  s.inventory = ["herb"];
  return s;
}

for (const [label, action] of /** @type {[string, Action][]} */ ([
  ["攻撃", { type: "move", dir: "e" }],
  ["足踏み", { type: "wait" }],
  ["アイテム使用", { type: "use", index: 0 }],
])) {
  test(`不具合の再現: 主人公が${label}のターンにも、仲間は敵に近づく`, () => {
    const s = standoff();
    const before = chebyshev(s.allies[0], s.monsters[0]);
    const next = reduce(s, action);
    assert.ok(chebyshev(next.allies[0], next.monsters[0]) < before, `${label}: 仲間が動かない`);
  });
}

test("不具合の再現（通路）: 主人公が攻撃しているターン、後ろの仲間は主人公のすぐ後ろまで詰める", () => {
  const s = fromAscii(["#########", "#M..@k..#", "#########"]);
  s.monsters[0] = { ...s.monsters[0], level: 30, hp: 999 };
  s.player = { ...s.player, hp: 999 };
  const next = reduce(s, { type: "move", dir: "e" });
  assert.equal(next.allies[0].x, 2);
});

test("一列の追従: 部屋の中でも 1 体目は主人公の真後ろ、2 体目はその後ろ", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 13, h: 5 }] };
  let s = fromAscii(["###############", "#.............#", "#.............#", "#UM@..........#", "#.............#", "#.............#", "###############"], room);
  for (let i = 0; i < 6; i++) s = reduce(s, { type: "move", dir: "e" });
  const cells = (/** @type {GameState} */ x) => x.allies.map((a) => `${a.x},${a.y}`).sort();
  assert.deepEqual(cells(s), [`${s.player.x - 1},${s.player.y}`, `${s.player.x - 2},${s.player.y}`].sort(), "真後ろに 1 体、その後ろに 1 体");
  for (let i = 0; i < 2; i++) s = reduce(s, { type: "move", dir: "s" });
  assert.deepEqual(cells(s), [s.trail[0], s.trail[1]].map((p) => `${p.x},${p.y}`).sort(), "曲がっても跡をたどる");
  assert.ok(s.trail.length <= ALLY_MOVE.trailLength);
});

test("敵が見えたら戦闘の動き（近づいて攻撃）、いなくなったら追従に戻る", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 11, h: 3 }] };
  let s = fromAscii(["#############", "#...........#", "#M.@....u...#", "#...........#", "#############"], room);
  s.monsters[0] = { ...s.monsters[0], level: 20, hp: 999 };
  s.player = { ...s.player, hp: 999 };
  const start = chebyshev(s.allies[0], s.monsters[0]);
  s = reduce(s, { type: "wait" });
  assert.ok(chebyshev(s.allies[0], s.monsters[0]) < start, "近づく");
  for (let i = 0; i < 6; i++) s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
  assert.ok(s.events.some((e) => e.kind === "attack" && e.attacker === s.allies[0].id), "攻撃する");
  const gone = reduce({ ...s, monsters: [] }, { type: "move", dir: "w" });
  const back = reduce(reduce(reduce(gone, { type: "move", dir: "w" }), { type: "move", dir: "w" }), { type: "move", dir: "w" });
  assert.equal(chebyshev(back.allies[0], back.player), 1, "追従に戻る");
});

test("援護は味方 1〜2 体越し。間が空・敵・壁の角・直線外・3 体越しでは撃たない", () => {
  const s = fromAscii(["#######", "#M@k..#", "#######"]);
  assert.equal(supportTarget(s, s.allies[0])?.id, s.monsters[0].id);
  const empty = fromAscii(["#######", "#M.k..#", "#######"]);
  assert.equal(supportTarget(empty, empty.allies[0]), null, "間が空");
  const far = fromAscii(["#######", "#MU@k.#", "#######"]);
  assert.equal(supportTarget(far, far.allies[0])?.id, far.monsters[0].id, "3 マス先");
  for (const row of ["#MUU@k#", "#M.@k.#", "#M#@k.#", "#Mk@k.#"]) {
    const blocked = fromAscii(["#######", row, "#######"]);
    if (blocked.monsters.length > 1) blocked.monsters[0].ail.sleep = 1;
    assert.equal(supportTarget(blocked, blocked.allies[0]), null, row);
  }
  const bent = fromAscii(["######", "#M@..#", "#..k.#", "######"]);
  assert.equal(supportTarget(bent, bent.allies[0]), null);
  assert.equal(supportTarget(far, far.allies[1])?.id, far.monsters[0].id, "前の仲間越し");
  const diag = fromAscii(["#####", "#M..#", "#.@##", "#.#k#", "#####"]);
  assert.equal(supportTarget(diag, diag.allies[0]), null, "壁の角越しには撃たない");
  const diagOpen = fromAscii(["#####", "#M..#", "#.@.#", "#..k#", "#####"]);
  assert.equal(supportTarget(diagOpen, diagOpen.allies[0])?.id, diagOpen.monsters[0].id, "斜めも撃てる");
});

for (const [row, rate] of /** @type {[string, number][]} */ ([["#M@k..#", 0.7], ["#MU@k.#", 0.5], ["#MUUk@#", 0.5]])) {
  test("援護の威力は従来の" + rate + "倍 " + row, () => {
    const s = fromAscii(["#######", row, "#######"], { level: 10 });
    s.monsters[0].hp = 9999;
    s.allies[0].tactic = "free";
    const ref = structuredClone(s);
    allyAttack(ref, createRng(7), ref.allies[0], 0, ALLY_MOVE.supportRate * rate);
    allyTurn(s, createRng(7), s.allies[0], 0);
    assert.ok(ref.monsters[0].hp < 9999);
    assert.deepEqual(s.events, ref.events);
  });
}

for (const [id, cd, shoots] of /** @type {[string, number, boolean][]} */ ([["needle", 0, true], ["needle", 1, false], ["sparks", 0, false]])) {
  test("一本道で遠距離優先、射程外や冷却中は援護 " + id + cd, () => {
    const s = fromAscii(["#######", "#MU@k.#", "#######"]);
    s.allies[0].skills = [{ id, cd }];
    allyTurn(s, createRng(7), s.allies[0], 0);
    assert.equal(s.events.some((e) => e.kind === "skill"), shoots);
    assert.equal(s.events.filter((e) => e.kind === "attack").length, 1);
  });
}

test("主人公が攻撃しているターンにも援護する", () => {
  const s = fromAscii(["#######", "#M@k..#", "#######"], { level: 10 });
  s.monsters[0].hp = 9999;
  const next = reduce(s, { type: "move", dir: "e" });
  assert.ok(next.events.some((e) => e.kind === "attack" && e.attacker === s.allies[0].id), "援護した");
  assert.ok(next.log.some((l) => l.includes("援護")) || next.events.some((e) => e.kind === "attack" && e.attacker === s.allies[0].id && !e.hit));
});
