import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSprite, spriteSize } from "@kit/pixel";
import { SPECIES } from "../src/data/monsters.js";
import { TILE } from "../src/data/dungeon.js";
import {
  SPRITE_SIZE, TILE_PALETTES, TILE_ART, TILE_SPRITES, PLAYER, MONSTER_SPRITES, ITEM_SPRITES, BOSS_TILES, SEAL_SPRITE, GRAVE_SPRITE, CHEST_SPRITE, WAYPOINT_SPRITE,
} from "../src/data/sprites/index.js";

/**
 * 絵が size×size（既定は 16）で、使う記号がすべてパレットにあることを確かめる。
 * @param {string} label
 * @param {readonly string[]} rows
 * @param {Readonly<Record<string, string | null>>} palette
 * @param {number} [size]
 */
function assertSprite(label, rows, palette, size = SPRITE_SIZE) {
  assert.deepEqual(checkSprite(rows, palette), [], label);
  assert.deepEqual(spriteSize(rows), { width: size, height: size }, label);
}

test("タイルの絵は 16×16 で、明るい版・暗い版のパレットに記号がそろう", () => {
  for (const [name, variants] of Object.entries(TILE_ART)) {
    assert.ok(variants.length >= 1, name);
    variants.forEach((rows, i) => {
      assertSprite(`${name}[${i}] lit`, rows, TILE_PALETTES.lit);
      assertSprite(`${name}[${i}] seen`, rows, TILE_PALETTES.seen);
    });
  }
  assert.deepEqual(Object.keys(TILE_PALETTES.lit).sort(), Object.keys(TILE_PALETTES.seen).sort());
});

test("床と壁は模様違いが 2〜3 種あり、マスの種類すべてに絵がある", () => {
  assert.ok(TILE_ART.floor.length >= 2 && TILE_ART.floor.length <= 3);
  assert.ok(TILE_ART.wall.length >= 2 && TILE_ART.wall.length <= 3);
  for (const id of Object.values(TILE)) assert.ok(TILE_SPRITES[id]?.length > 0, `TILE ${id}`);
});

test("主人公はすべての向きのコマが 16×16 で、記号がパレットにそろう", () => {
  for (const [view, art] of Object.entries(PLAYER.views)) {
    for (const [pose, frames] of Object.entries(art.poses)) frames.forEach((rows, i) => assertSprite(`player.${view}.${pose}[${i}]`, rows, PLAYER.palette));
  }
});

test("全種族に 2 コマの絵と、通常・色違いのパレットがある", () => {
  for (const s of SPECIES) {
    const sprite = MONSTER_SPRITES[s.id];
    assert.ok(sprite, `${s.id} の絵がない`);
    assert.equal(sprite.frames.length, 2, s.id);
    if (!s.unique && !s.boss) assert.notDeepEqual(sprite.shinyPalette, sprite.palette, `${s.id} の色違いが通常と同じ`); // 専用の中ボスと大ボスは色違いにならない
    // 大ボスとぬし専用モンスターは 4 マスに 1 ドットずつ細かく描く（GD 57 章）。大ボスはさらに倍の 64×64 も使える
    const size = s.boss && sprite.frames[0].length === SPRITE_SIZE * 4 ? SPRITE_SIZE * 4 : s.boss || s.lord ? SPRITE_SIZE * 2 : SPRITE_SIZE;
    if (s.boss) for (const rows of [sprite.attack, sprite.down]) assertSprite(`${s.id} 攻撃・やられ`, rows ?? [], sprite.palette, size);
    sprite.frames.forEach((rows, i) => {
      assertSprite(`${s.id}[${i}]`, rows, sprite.palette, size);
      assertSprite(`${s.id}[${i}] shiny`, rows, sprite.shinyPalette, size);
    });
  }
});

test("アイテムの絵は 16×16 で、記号がパレットにそろう", () => {
  for (const [id, sprite] of Object.entries(ITEM_SPRITES)) assertSprite(id, sprite.rows, sprite.palette);
});

test("ボス部屋の絵は 16×16 で、明るい版・暗い版のパレットに記号がそろい、燭台の炎は 3 コマ", () => {
  const all = [...BOSS_TILES.floor, ...BOSS_TILES.wall, BOSS_TILES.pillar, ...BOSS_TILES.candle, BOSS_TILES.circle];
  all.forEach((rows, i) => {
    assertSprite(`boss[${i}] lit`, rows, BOSS_TILES.palettes.lit);
    assertSprite(`boss[${i}] seen`, rows, BOSS_TILES.palettes.seen);
  });
  assert.equal(BOSS_TILES.candle.length, 3);
  assert.deepEqual(Object.keys(BOSS_TILES.palettes.lit).sort(), Object.keys(BOSS_TILES.palettes.seen).sort());
});

test("封印の絵は 16×16 で、明るい版・暗い版のパレットに記号がそろう", () => {
  for (const [name, palette] of Object.entries(CHEST_SPRITE.palettes)) assertSprite(`chest ${name}`, CHEST_SPRITE.rows, palette);
  assertSprite("grave lit", GRAVE_SPRITE.rows, GRAVE_SPRITE.palettes.lit);
  assertSprite("grave seen", GRAVE_SPRITE.rows, GRAVE_SPRITE.palettes.seen);
  for (const [name, palette] of Object.entries(WAYPOINT_SPRITE.palettes)) assertSprite(`waypoint ${name}`, WAYPOINT_SPRITE.rows, palette);
  assertSprite("seal lit", SEAL_SPRITE.rows, SEAL_SPRITE.palettes.lit);
  assertSprite("seal seen", SEAL_SPRITE.rows, SEAL_SPRITE.palettes.seen);
});
