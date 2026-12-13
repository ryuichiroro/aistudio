import { BOSS_GATES, BOSS_CHOICES } from "../src/data/bosses.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce, createGame } from "../src/core/reduce.js";
import { expForNext, gainExp, scoreOf } from "../src/core/progress.js";
import { playerStats } from "../src/core/stats.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS, LEVEL } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii, onOpenStairs } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/**
 * 倒れるまで東を攻撃し続ける（プレイヤーの HP は毎回戻す）。
 * @param {GameState} s
 */
function fightEast(s) {
  for (let i = 0; i < 200 && s.monsters.length > 0 && s.status === "playing"; i++) {
    s = reduce(s, { type: "move", dir: "e" });
    s = { ...s, player: { ...s.player, hp: 999 } };
  }
  return s;
}

test("必要経験値は floor(3.6 × L²)", () => {
  assert.deepEqual([1, 2, 3, 10].map(expForNext), [3, 14, 32, 360]);
});

test("経験値で必要なだけレベルが上がり、増えた最大 HP の分だけ回復する", () => {
  const s = fromAscii(["###", "#@#", "###"]);
  s.player.hp = 3;
  gainExp(s, createRng(1), 20); // 3 で Lv2、14 で Lv3
  assert.equal(s.player.level, 3);
  assert.equal(s.player.exp, 20);
  assert.equal(s.player.hp, 3 + playerStats(3).hp - playerStats(1).hp);
  assert.equal(s.log.filter((l) => l.includes("レベルが上がった")).length, 2);
});

test("最大 Lv で止まる", () => {
  const s = fromAscii(["###", "#@#", "###"]);
  gainExp(s, createRng(1), 10 ** 7);
  assert.equal(s.player.level, LEVEL.maxLevel);
});

test("倒すと 種族の経験値 × Lv を得る", () => {
  const s = fightEast(fromAscii(["#####", "#@k.#", "#####"], { level: 3, rooms: [{ x: 1, y: 1, w: 3, h: 1 }] }));
  assert.equal(s.kills, 1);
  assert.equal(s.player.exp, speciesById("karatoge").exp * 3);
});

test("ボスを倒すとクリア。以後の移動は無視され、restart で最初から", () => {
  const arena = fromAscii(["#####", "#@B.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  arena.monsters[0].gate = BOSS_GATES.length; // 関門は越えたあと（GD 33 章。関門は boss-gimmicks.test.js）
  const s = fightEast(arena);
  assert.equal(s.status, "cleared");
  assert.match(s.log.at(-1) ?? "", /踏破/);
  assert.equal(reduce(s, { type: "move", dir: "w" }), s);
  assert.equal(reduce(s, { type: "restart", seed: 9 }).status, "playing");
  assert.equal(scoreOf({ ...s, floor: FLOORS.last }), FLOORS.last * 100 + 5 + 500);
});

test("階段の上で降りると次の階。HP・満腹度・持ち物・Lv を引き継ぎ、階段の外では降りられない", () => {
  let s = createGame(21);
  assert.equal(reduce(s, { type: "descend" }), s, "階段の外");
  for (let floor = 1; floor < FLOORS.last; floor++) {
    assert.ok(s.map.tiles.indexOf(TILE.stairs) >= 0, `${floor}F に階段がある`);
    s = onOpenStairs(s);
    s = { ...s, inventory: ["herb"], player: { ...s.player, hp: 7, satiety: 42, level: 4 } };
    s = reduce(s, { type: "descend" });
    assert.equal(s.floor, floor + 1);
    assert.deepEqual([s.player.hp, s.player.satiety, s.player.level, s.inventory], [7, 42, 4, ["herb"]]);
  }
  assert.equal(s.map.tiles.indexOf(TILE.stairs), -1, "最後の階に階段はない");
  const bosses = s.monsters.filter((m) => BOSS_CHOICES.includes(m.species));
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].level, 8);
  assert.equal(bosses[0].shiny, false);
  assert.equal(s.monsters.length, 1 + FLOORS.bossEscorts);
});

test("同じ state から降りると同じ階になる", () => {
  const on = onOpenStairs(createGame(33));
  assert.deepEqual(reduce(on, { type: "descend" }), reduce(on, { type: "descend" }));
});
