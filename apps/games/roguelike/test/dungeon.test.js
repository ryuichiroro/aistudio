import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { generateDungeon } from "../src/core/dungeon.js";
import { createGame } from "../src/core/reduce.js";
import { FLOOR_LAYOUT, layoutFor, TILE, WALKABLE_TILES } from "../src/data/dungeon.js";

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);

/**
 * 4 方向の塗りつぶしで start から届く通れるマス（床・階段）の添字。
 * @param {{ width: number, height: number, tiles: number[] }} map
 * @param {{ x: number, y: number }} start
 */
function reachable(map, start) {
  const seen = new Set([start.y * map.width + start.x]);
  const queue = [start];
  while (queue.length > 0) {
    const p = /** @type {{ x: number, y: number }} */ (queue.pop());
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx;
      const y = p.y + dy;
      const i = y * map.width + x;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height || seen.has(i)) continue;
      if (!WALKABLE_TILES.includes(map.tiles[i])) continue;
      seen.add(i);
      queue.push({ x, y });
    }
  }
  return seen;
}

test("同じシードで同じダンジョン、違うシードで違うダンジョン", () => {
  assert.deepEqual(createGame(42), createGame(42));
  assert.deepEqual(generateDungeon(createRng(42), layoutFor(1)), generateDungeon(createRng(42), layoutFor(1)));
  assert.notDeepEqual(createGame(42).map.tiles, createGame(43).map.tiles);
});

test("複数シードで全部屋が連結し、床と階段はすべて届く", () => {
  for (const seed of SEEDS) {
    const { map, player } = createGame(seed);
    const seen = reachable(map, player);
    for (const r of map.rooms) {
      const cells = [];
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (map.tiles[y * map.width + x] !== TILE.block) cells.push(y * map.width + x);
      assert.ok(cells.every((i) => seen.has(i)), `seed ${seed}: 部屋 (${r.x},${r.y}) に届かないマスがある`);
    }
    const floors = map.tiles.filter((t) => WALKABLE_TILES.includes(t)).length;
    assert.equal(map.tiles.filter((t) => t === TILE.stairs).length, 1, `seed ${seed}: 1F の階段は 1 つ`);
    assert.equal(seen.size, floors, `seed ${seed}: 孤立した床がある`);
  }
});

test("大きさ・部屋数・外周が仕様どおり", () => {
  for (const seed of SEEDS) {
    const { map, player } = createGame(seed);
    const layout = layoutFor(1);
    assert.equal(map.width, layout.width);
    assert.equal(map.height, layout.height);
    assert.equal(map.tiles.length, map.width * map.height);
    assert.ok(map.rooms.length >= layout.roomsMin && map.rooms.length <= layout.roomsMax, `seed ${seed}`);
    for (let x = 0; x < map.width; x++) {
      assert.equal(map.tiles[x], TILE.wall);
      assert.equal(map.tiles[(map.height - 1) * map.width + x], TILE.wall);
    }
    for (let y = 0; y < map.height; y++) {
      assert.equal(map.tiles[y * map.width], TILE.wall);
      assert.equal(map.tiles[y * map.width + map.width - 1], TILE.wall);
    }
    assert.equal(map.tiles[player.y * map.width + player.x], TILE.floor);
  }
});

test("状態は JSON 往復で同値", () => {
  const state = createGame(2024);
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
});
