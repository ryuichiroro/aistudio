import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite } from "@kit/pixel";
import { createGame } from "../src/core/reduce.js";
import { walkDistances } from "../src/core/midboss-place.js";
import { FLOORS } from "../src/data/rules.js";
import { TILE, WALKABLE_TILES, layoutFor } from "../src/data/dungeon.js";
import { THEMES, lookCount, themeById, themeKey, themesForFloor } from "../src/data/themes/index.js";
import { STAIRS } from "../src/data/sprites/tiles.js";
import { ambientParticles, mapColors, themeTileLayers } from "../src/ui/scenery.js";

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

test("景色のデータ: 10 種、ボス専用は 1 種、絵はパレットに合い、床・壁は 2〜3 種、見たことがある版も同じ記号", () => {
  assert.equal(THEMES.length, 10);
  assert.equal(THEMES.filter((t) => t.boss).length, 1);
  assert.equal(new Set(THEMES.map((t) => t.name)).size, 10);
  for (const t of THEMES) {
    assert.deepEqual(Object.keys(t.palettes.seen).sort(), Object.keys(t.palettes.lit).sort(), t.id);
    assert.ok(t.floor.length >= 2 && t.floor.length <= 3 && t.wall.length >= 2 && t.wall.length <= 3, t.id);
    assert.ok(t.decos.some((d) => d.block) && t.decos.some((d) => !d.block), `${t.id}: 通れる飾りと通れない飾り`);
    for (const rows of [...t.floor, ...t.wall, STAIRS, ...t.decos.map((d) => d.rows)]) {
      assert.deepEqual(checkSprite(rows, t.palettes.lit), [], t.id);
    }
    assert.ok(t.particles.color in t.palettes.lit && t.map.floor in t.palettes.lit && t.map.wall in t.palettes.lit, t.id);
  }
});

test("同じシードなら同じ景色。出てくる階の範囲を守り、ボス階は専用の景色", () => {
  const seenPerFloor = new Map();
  for (const seed of SEEDS) {
    for (let floor = 1; floor <= FLOORS.last; floor++) {
      const a = createGame(seed, { startFloor: floor });
      assert.equal(createGame(seed, { startFloor: floor }).theme, a.theme, "再現性");
      const theme = themeById(a.theme);
      assert.equal(theme.id, a.theme);
      if (floor === FLOORS.last) assert.ok(theme.boss, "ボス階は専用");
      else {
        assert.ok(!theme.boss && floor >= theme.floors[0] && floor <= theme.floors[1], `${floor}F に ${theme.id}`);
        assert.ok(themesForFloor(floor, false).includes(theme));
      }
      seenPerFloor.set(floor, new Set([...(seenPerFloor.get(floor) ?? []), a.theme]));
    }
  }
  for (let floor = 1; floor < FLOORS.last; floor++) assert.ok(seenPerFloor.get(floor).size >= 2, `${floor}F で景色が選ばれて変わる`);
  assert.equal(createGame(5, { startFloor: 3, theme: "frozenHollow" }).theme, "frozenHollow", "開発用の指定");
});

test("1.5 倍の広さの全階で、通れない飾りを置いた後も全部の通れるマスがつながる", () => {
  let blocks = 0;
  for (const seed of SEEDS) {
    for (let floor = 1; floor <= FLOORS.last; floor++) {
      const s = createGame(seed, { startFloor: floor });
      const layout = layoutFor(floor);
      assert.equal(s.map.width, layout.width);
      assert.equal(s.map.height, layout.height);
      const dist = walkDistances(s.map, s.player);
      const walkable = s.map.tiles.filter((t) => WALKABLE_TILES.includes(t)).length;
      assert.equal(dist.filter((d) => d >= 0).length, walkable, `シード ${seed} ${floor}F: 孤立したマス`);
      for (const r of s.map.rooms) {
        assert.ok(dist[r.y * s.map.width + r.x] >= 0 || s.map.tiles[r.y * s.map.width + r.x] === TILE.block, `シード ${seed} ${floor}F: 部屋に届く`);
      }
      blocks += s.map.tiles.filter((t) => t === TILE.block).length;
      for (const u of [s.player, ...s.monsters, ...s.items]) assert.notEqual(s.map.tiles[u.y * s.map.width + u.x], TILE.block, "飾りの上に駒やアイテムはない");
    }
  }
  assert.ok(blocks > 100, `通れない飾りが置かれている（${blocks}）`);
});

test("描画: 通れない飾りは床に重ね、地図の色と舞う粒は景色から決まる（同じ時刻なら同じ）", () => {
  for (const t of THEMES) {
    const layers = themeTileLayers(t.id, TILE.block, 4, 7, true);
    assert.equal(layers.length, 2);
    assert.ok(t.floor.includes(layers[0].rows));
    assert.ok(t.decos.some((d) => d.block && d.rows === layers[1].rows));
    assert.ok(t.wall.includes(themeTileLayers(t.id, TILE.wall, 4, 7, false)[0].rows));
    assert.equal(themeTileLayers(t.id, TILE.wall, 4, 7, false)[0].palette, t.palettes.seen);
    assert.equal(mapColors(t.id).wall, t.palettes.lit[t.map.wall]);
    const a = ambientParticles(t.id, 640, 480, 32, 1234, false);
    assert.deepEqual(a, ambientParticles(t.id, 640, 480, 32, 1234, false));
    assert.ok(a.length > 0 && a.every((p) => p.x >= 0 && p.x < 640 && p.y >= 0 && p.y < 480));
    assert.ok(ambientParticles(t.id, 640, 480, 32, 1234, true).length < a.length, "動きを減らすと少ない");
  }
});

test("1〜4 階では同じ景色が二度出ない（もう出た景色は選ばない）", async () => {
  const { pickTheme } = await import("../src/core/scenery.js");
  const { createRng } = await import("@kit/rng");
  for (let seed = 1; seed <= 50; seed++) {
    const rng = createRng(seed);
    /** @type {string[]} */
    const past = [];
    for (let f = 1; f <= 4; f++) past.push(pickTheme(rng, f, false, past));
    assert.equal(new Set(past).size, 4, past.join(","));
  }
});

test("見た目違い: どの景色も 2 つずつ。名前とパレットだけが変わり、記号はもとと同じ。階に入ると 3 つの見た目から選ぶ", () => {
  for (const t of THEMES) {
    assert.equal(lookCount(t.id), 3, t.id);
    for (let i = 1; i < 3; i++) {
      const v = themeById(themeKey(t.id, i));
      assert.notEqual(v.name, t.name);
      assert.deepEqual(Object.keys(v.palettes.lit), Object.keys(t.palettes.lit));
      assert.notDeepEqual(v.palettes.lit, t.palettes.lit);
      assert.equal(v.floor, t.floor);
      for (const c of Object.values(v.palettes.lit)) assert.ok(c === null || /^#[0-9a-f]{6}$/.test(c), String(c));
    }
  }
  const looks = new Set(Array.from({ length: 30 }, (_, i) => createGame(i + 1).look));
  assert.deepEqual([...looks].sort(), [0, 1, 2]);
});
