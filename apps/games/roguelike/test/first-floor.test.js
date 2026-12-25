// 1 階の難しさ（GD 222 章）: 主人公の攻撃、通常の敵 1 体の 1 ターンの攻撃、ダンジョンごとの敵の底上げ。
import assert from "node:assert/strict";
import { test } from "node:test";
import { targets, worstTurn } from "../scripts/balance-threat.js";
import { monsterStats, foePower, speciesForFloor } from "../src/core/monster.js";
import { allyFromOffer } from "../src/core/allies.js";
import { createGame } from "../src/core/new-game.js";
import { playerStats } from "../src/core/stats.js";
import { FOE_POWER } from "../src/data/rules.js";

test("HP 満タンの Lv1 の主人公は、1 階の通常の敵 1 体の 1 ターンの攻撃では倒れない（中ボスとぬしは除く）", () => {
  const { player } = targets();
  for (const id of speciesForFloor(1)) {
    const { damage, by } = worstTurn(id, "player");
    assert.ok(damage > 0 && damage < player.hp, `${id}: ${by.join("＋")} で ${damage}（HP ${player.hp}）`);
  }
});

test("Lv1 の主人公の攻撃は 9", () => {
  assert.equal(playerStats(1).atk, 9);
});

test("敵の底上げは通常ダンジョンの 3〜5 階だけ。1・2 階と、強敵ダンジョン・ぬしの巣窟は変わらない", () => {
  FOE_POWER.forEach((power, i) => {
    const floor = i + 1;
    assert.equal(foePower(floor), power * [1, 1, 1.03, 1.03, 1.1][i]);
    for (const dungeon of ["hard", "nushiDen"]) assert.equal(foePower(floor, dungeon), power, `${dungeon} ${floor}F`);
  });
  for (const seed of [1, 2, 3]) {
    const [usual, den] = [createGame(seed, { startFloor: 5 }), createGame(seed, { startFloor: 5, dungeon: "nushiDen" })];
    const boss = (/** @type {typeof usual} */ s) => /** @type {NonNullable<ReturnType<typeof s.monsters.find>>} */ (s.monsters.find((m) => m.species === usual.monsters[0].species));
    assert.ok(monsterStats(boss(usual)).atk > monsterStats(boss(den)).atk);
    for (const m of createGame(seed, { startFloor: 2 }).monsters.filter((x) => !x.home && !x.lair)) assert.equal(m.power, FOE_POWER[1]);
  }
});

test("5 階で仲間にしたモンスターは、敵の底上げを引き継がない", () => {
  const state = createGame(1, { startFloor: 5 });
  const m = state.monsters[1];
  assert.equal(m.power, FOE_POWER[4] * 1.1);
  const ally = allyFromOffer(state, { species: m.species, level: m.level, ivs: m.ivs, shiny: false, x: 0, y: 0, skills: m.skills });
  assert.deepEqual(monsterStats(ally), monsterStats({ species: m.species, level: m.level, ivs: m.ivs }));
});
