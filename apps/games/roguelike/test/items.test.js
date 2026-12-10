import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce, createGame } from "../src/core/reduce.js";
import { rollItemKind } from "../src/core/items.js";
import { playerStats } from "../src/core/stats.js";
import { ITEMS } from "../src/data/items.js";
import { FLOORS, INVENTORY_MAX, SATIETY } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { ITEM_SPRITES } from "../src/data/sprites/index.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/**
 * 持ち物に kind を持たせた敵のいない小部屋。
 * @param {string[]} inventory
 * @returns {GameState}
 */
function withItems(inventory) {
  const s = fromAscii(["######", "#.@..#", "######"]);
  return { ...s, inventory };
}

test("癒し草: HP +30（最大 HP まで）、1 ターン使って持ち物から消える", () => {
  const s = withItems(["herb", "bread"]);
  s.player = { ...s.player, level: 10, hp: 5 };
  const next = reduce(s, { type: "use", index: 0 });
  assert.equal(next.player.hp, 35);
  assert.deepEqual(next.inventory, ["bread"]);
  assert.equal(next.turn, 1);
  const full = reduce({ ...s, player: { ...s.player, level: 1, hp: 15 } }, { type: "use", index: 0 });
  assert.equal(full.player.hp, playerStats(1).hp);
});

test("保存パン: 満腹度 +50（最大 100 まで）", () => {
  const s = withItems(["bread"]);
  s.player = { ...s.player, satiety: 10 };
  assert.equal(reduce(s, { type: "use", index: 0 }).player.satiety, 60);
  s.player = { ...s.player, satiety: 80 };
  assert.equal(reduce(s, { type: "use", index: 0 }).player.satiety, SATIETY.max);
});

test("招き笛: その階の仲間率 +25%、次の階で 0 に戻る", () => {
  const s = withItems(["flute"]);
  const used = reduce(s, { type: "use", index: 0 });
  assert.equal(used.recruitBonus, 0.25);
  const onStairs = createGame(5);
  const stairs = onStairs.map.tiles.indexOf(TILE.stairs);
  const moved = { ...onStairs, recruitBonus: 0.25, player: { ...onStairs.player, x: stairs % onStairs.map.width, y: Math.floor(stairs / onStairs.map.width) } };
  assert.equal(reduce(moved, { type: "descend" }).recruitBonus, 0);
});

test("見通しの紙: 通れるマスとそれに接する壁がすべて既知になる", () => {
  const s = createGame(11);
  const next = reduce({ ...s, inventory: ["chart"] }, { type: "use", index: 0 });
  s.map.tiles.forEach((t, i) => { if (t !== TILE.wall) assert.equal(next.seen[i], 1, `マス ${i}`); });
  assert.ok(next.seen.includes(0), "通路から離れた岩盤は見えないまま");
});

test("持ち物の範囲外の use は何も起きない", () => {
  const s = withItems(["herb"]);
  assert.equal(reduce(s, { type: "use", index: 1 }), s);
  assert.equal(reduce(s, { type: "use", index: -1 }), s);
});

test("乗ると自動で拾い、いっぱいなら拾わない", () => {
  const s = withItems([]);
  s.items = [{ kind: "herb", x: 3, y: 1 }];
  const picked = reduce(s, { type: "move", dir: "e" });
  assert.deepEqual(picked.inventory, ["herb"]);
  assert.deepEqual(picked.items, []);
  const full = reduce({ ...s, inventory: new Array(INVENTORY_MAX).fill("bread") }, { type: "move", dir: "e" });
  assert.equal(full.inventory.length, INVENTORY_MAX);
  assert.equal(full.items.length, 1);
  assert.match(full.log.at(-1) ?? "", /拾えない/);
});

test("1 階に 3〜5 個置かれ、どれも床の上。その階で出るものだけが重みどおりに出る", () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = createGame(seed);
    assert.ok(s.items.length >= FLOORS.itemsMin && s.items.length <= FLOORS.itemsMax, `seed ${seed}`);
    for (const it of s.items) assert.equal(s.map.tiles[it.y * s.map.width + it.x], TILE.floor);
  }
  const rng = createRng(3);
  /** @type {Record<string, number>} */
  const counts = {};
  const n = 20000;
  for (let i = 0; i < n; i++) { const k = rollItemKind(rng, 2); counts[k] = (counts[k] ?? 0) + 1; }
  const pool = ITEMS.filter((i) => (i.minFloor ?? 1) <= 2);
  const total = pool.reduce((a, i) => a + i.weight, 0);
  for (const it of pool) assert.ok(Math.abs(counts[it.id] / n - it.weight / total) < 0.02, it.id);
  for (const it of ITEMS.filter((i) => (i.minFloor ?? 1) > 2)) assert.equal(counts[it.id], undefined, it.id);
});

test("全アイテムに絵がある", () => {
  for (const it of ITEMS) assert.ok(ITEM_SPRITES[it.id], it.id);
});

test("全アイテムに説明文があり、効果の量と食い違わない", () => {
  for (const item of ITEMS) {
    assert.ok(item.description.length > 0, item.id);
    if (item.effect === "heal" || item.effect === "food" || item.effect === "healParty" || item.effect === "blast" || item.effect === "throw") assert.ok(item.description.includes(String(item.amount)), item.id);
    if (item.turns) assert.ok(item.description.includes(String(item.turns)), item.id);
    for (const v of Object.values(item.bonus ?? {})) assert.ok(item.description.includes(`+${v}`), item.id);
    if (item.effect === "recruit" || item.special === "recruit") assert.ok(item.description.includes(`${Math.round(item.amount * 100)}%`), item.id);
  }
});
