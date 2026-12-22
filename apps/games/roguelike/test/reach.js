// テスト用: 開始地点から中ボスと階段まで歩いて行けるかを、1000 シードで確かめる（GD 214 章）。並列に走るように、階ごとに reach-<階>.test.js へ分ける。
import { test } from "node:test";
import assert from "node:assert/strict";
import { toIndex } from "@kit/grid";
import { createGame } from "../src/core/new-game.js";
import { walkDistances } from "../src/core/midboss-place.js";
import { TILE } from "../src/data/dungeon.js";

/** @param {number} startFloor */
export function testReach(startFloor) {
  test(`${startFloor} 階: 1000 シードで、開始地点から中ボスと階段まで行ける`, () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const s = createGame(seed, { startFloor });
      const far = walkDistances(s.map, s.player);
      const boss = s.monsters.find((m) => m.home);
      const stairs = s.map.tiles.indexOf(TILE.stairs);
      assert.ok(boss && far[toIndex(boss, s.map.width)] > 0, `シード ${seed}: 中ボス`);
      assert.ok(stairs >= 0 && far[stairs] > 0, `シード ${seed}: 階段`);
    }
  });
}
