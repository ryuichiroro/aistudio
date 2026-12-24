// 大技の向きと距離（GD 249.5）: 狩りの号令と銀閃が 8 方向で当たること、確認用の始め方の敵の置き方。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { artAim } from "../src/core/hero-arts.js";
import { reduce } from "../src/core/reduce.js";
import { heroKit } from "../src/data/heroes.js";
import { readStart } from "../src/start.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/data/heroes.js").HeroId} HeroId */
const strikes = (/** @type {GameState} */ s, /** @type {string} */ art) => s.events.filter((e) => e.kind === "attack" && e.skill === art).map((e) => /** @type {any} */ (e));

/** 8 方向 @type {[import("@kit/grid").Dir, number, number][]} */
const AROUND = [["n", 0, -1], ["ne", 1, -1], ["e", 1, 0], ["se", 1, 1], ["s", 0, 1], ["sw", -1, 1], ["w", -1, 0], ["nw", -1, -1]];
/** 広い部屋の真ん中の主人公と、そこから (dx, dy) の敵 1 体。mates は仲間の位置 @param {HeroId} hero @param {string} art @param {number} dx @param {number} dy @param {number[][]} [mates] */
function facing(hero, art, dx, dy, mates = []) {
  const rows = Array.from({ length: 15 }, (_, y) => [...(y % 14 === 0 ? "#".repeat(15) : `#${".".repeat(13)}#`)]);
  rows[7][7] = "@";
  for (const [x, y] of mates) rows[7 + y][7 + x] = "M";
  rows[7 + dy][7 + dx] = "k";
  const s = fromAscii(rows.map((r) => r.join("")), { rooms: [{ x: 1, y: 1, w: 13, h: 13 }] });
  s.hero = hero;
  Object.assign(s.player, { art, hp: 9999, skills: [{ id: heroKit(hero)?.skill.id ?? "", cd: 0 }] });
  s.monsters[0].hp = 9999;
  return s;
}
/** 大技が当たるまで乱数を変えて出す @param {GameState} s @param {import("../src/core/reduce.js").Action} action @param {string} art */
function landed(s, action, art) {
  for (let seed = 1; seed <= 40; seed++) {
    const hits = strikes(reduce({ ...s, rngState: createRng(seed).getState() }, action), art);
    if (hits.length > 0 && hits.every((e) => e.hit && e.damage > 0)) return hits;
  }
  return [];
}

test("狩りの号令: けしかけた敵が 8 方向のどこにいても、離れていても、仲間全員が当てる", () => {
  for (const [name, x, y] of AROUND) for (const far of [1, 2, 5]) {
    const mates = [[2, 1], [-2, -1]]; // どの敵の位置とも重ならない
    const s = facing("C", "huntcall", x * far, y * far, mates);
    const [foe] = s.monsters;
    const called = reduce(s, { type: "skill", slot: 0, target: foe.id });
    assert.equal(called.encore?.foe, foe.id, `${name} ${far}`);
    assert.deepEqual(landed(called, { type: "art" }, "huntcall").map((e) => e.target), [foe.id, foe.id], `${name} ${far}`);
  }
});

test("銀閃: 8 方向のどの敵にも当たり、向きの違う敵には当たらない", () => {
  for (const [dir, x, y] of AROUND) {
    const s = facing("A", "silverflash", x, y);
    s.encore = { until: s.turn };
    assert.deepEqual(landed(s, { type: "art", dir }, "silverflash").map((e) => e.target), [s.monsters[0].id], dir);
    for (const [other] of AROUND) if (other !== dir) assert.notEqual(artAim(s, other)?.why, null, `${dir} の敵に ${other}`);
  }
});

test("?debug=art-huntcall は、けしかける敵を自分で選ぶ所から。敵は右・上・左と離れた所にいて、どれも選べて出せる", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = readStart("?debug=art-huntcall").newGame(seed, "A");
    assert.deepEqual([s.encore, s.quarry, s.player.skills[0].cd], [undefined, undefined, 0]);
    assert.deepEqual(s.monsters.map((m) => [m.x - s.player.x, m.y - s.player.y]), [[1, 0], [0, -1], [-1, 0], [3, -2]], `シード ${seed}`);
    for (const m of s.monsters) {
      const next = reduce(reduce(s, { type: "skill", slot: 0, target: m.id }), { type: "art" });
      assert.deepEqual([...new Set(strikes(next, "huntcall").map((e) => e.target))], [m.id], `シード ${seed}`);
    }
  }
  assert.ok(readStart("?debug=art-packbeat").newGame(5, "A").encore, "ほかの大技は、今までどおり受付中から");
});
