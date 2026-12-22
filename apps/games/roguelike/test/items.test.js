import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce, createGame } from "../src/core/reduce.js";
import { itemOdds, rollItemKind } from "../src/core/item-place.js";
import { playerStats } from "../src/core/stats.js";
import { ITEMS, itemById } from "../src/data/items.js";
import { FLOORS, INVENTORY_MAX, SATIETY } from "../src/data/rules.js";
import { TILE, layoutFor } from "../src/data/dungeon.js";
import { ITEM_SPRITES } from "../src/data/sprites/index.js";
import { fromAscii, onOpenStairs, settle } from "./helpers.js";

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

test("上薬草: 薬草の 2 倍回復する、コモンのアイテム（GD 129・130 章）", () => {
  assert.deepEqual([itemById("herb").name, itemById("highherb").name], ["薬草", "上薬草"]);
  assert.equal(itemById("highherb").amount, itemById("herb").amount * 2);
  assert.equal(itemById("highherb").rarity, undefined);
  const s = fromAscii(["####", "#@.#", "####"]);
  s.player.level = 20;
  s.player.hp = 10;
  s.inventory = ["highherb"];
  const next = reduce(s, { type: "use", index: 0 });
  assert.ok(next.player.hp >= 70 && next.player.hp <= 72);
  assert.deepEqual(next.inventory, []);
});

test("薬草: HP +30（最大 HP まで）、1 ターン使って持ち物から消える", () => {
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
  const moved = { ...onOpenStairs(createGame(5)), recruitBonus: 0.25 };
  assert.equal(reduce(moved, { type: "descend" }).recruitBonus, 0);
});

test("見通しの紙: 通れるマスとそれに接する壁がすべて既知になる", () => {
  const s = settle(createGame(11));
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
  assert.match(full.log.at(-1) ?? "", /持ち物がいっぱい/);
});

test("どれも床の上で重ならない。レア度の確率と重みどおりに出る", () => {
  for (let seed = 1; seed < 60; seed++) {
    const s = createGame(seed);
    assert.ok(s.items.length >= layoutFor(1).itemsMin && new Set(s.items.map((it) => `${it.x},${it.y}`)).size === s.items.length, `seed ${seed}`);
    for (const it of s.items) assert.equal(s.map.tiles[it.y * s.map.width + it.x], TILE.floor);
  }
  const rng = createRng(3);
  /** @type {Record<string, number>} */
  const counts = {};
  const n = 20000;
  for (let i = 0; i < n; i++) { const k = rollItemKind(rng, 2); counts[k] = (counts[k] ?? 0) + 1; }
  for (const it of ITEMS) assert.ok(Math.abs((counts[it.id] ?? 0) / n - itemOdds(it, 2)) < 0.02, it.id);
});

test("全アイテムに絵がある", () => {
  for (const it of ITEMS) assert.ok(ITEM_SPRITES[it.id], it.id);
});

test("全アイテムに説明文があり、効果の量と食い違わない", () => {
  for (const item of ITEMS) {
    assert.ok(item.description.length > 0, item.id);
    if (item.effect === "heal" || item.effect === "food" || item.effect === "healParty" || item.effect === "blast" || item.effect === "throw") assert.ok(item.description.includes(String(item.amount)), item.id);
    if (item.turns) assert.ok(item.description.includes(String(item.turns)), item.id);
    for (const v of Object.values(item.bonus ?? {})) assert.ok(item.description.includes(v < 0 ? `−${-v}` : `+${v}`), item.id);
    if (item.effect === "recruit" || item.special === "recruit") assert.ok(item.description.includes(`${Math.round(item.amount * 100)}%`), item.id);
  }
});

test("蜜餅: 自分の HP と満腹度を 20 ずつ回復し、最大は超えない（GD 142 章）", () => {
  const s = withItems(["honeycake"]);
  s.player.level = 10;
  s.player.hp = 5;
  s.player.satiety = 30;
  const t = reduce(s, { type: "use", index: 0 });
  assert.equal(itemById("honeycake").amount, 20);
  assert.ok(t.player.hp >= 25 && t.player.hp <= 26, "自然回復の分だけ増えることがある");
  assert.ok(t.player.satiety >= 49 && t.player.satiety <= 50);
  assert.equal(t.inventory.length, 0);
  const full = reduce({ ...s, player: { ...s.player, hp: playerStats(10).hp, satiety: SATIETY.max } }, { type: "use", index: 0 });
  assert.equal(full.player.hp, playerStats(10).hp);
  assert.ok(full.player.satiety <= SATIETY.max);
});

test("うたた寝玉: まっすぐ先の最初の敵だけが眠り、中ボスには短い。打つと起きる（GD 142 章）", () => {
  const item = itemById("dozeball");
  const s = fromAscii(["##########", "#@..m..k.#", "##########"], { rooms: [{ x: 1, y: 1, w: 8, h: 1 }] });
  s.inventory = ["dozeball"];
  assert.equal(reduce(s, { type: "use", index: 0 }), s, "向きが要る");
  const t = reduce(s, { type: "use", index: 0, dir: "e" });
  assert.deepEqual(t.monsters.map((m) => m.ail.sleep > 0), [true, false]);
  assert.equal(t.monsters[0].ail.sleep, (item.turns ?? 0) - 1, "使ったターンに 1 減る");
  assert.equal(t.monsters[0].x, 4, "動かない");
  const mid = structuredClone(s);
  mid.monsters[0].home = { x: 4, y: 1 };
  assert.equal(reduce(mid, { type: "use", index: 0, dir: "e" }).monsters[0].ail.sleep, (item.strongTurns ?? 0) - 1);
  const miss = reduce(s, { type: "use", index: 0, dir: "w" });
  assert.deepEqual([miss.inventory.length, miss.turn], [0, 1]);
});

test("コモンの装備は 2 階まで。3 階からは床に置かれず、ほかのコモンの割合はそのまま（GD 150 章）", () => {
  const plain = ITEMS.filter((i) => i.effect === "equip" && i.rarity === undefined && i.weight > 0);
  assert.ok(plain.length > 0);
  for (const i of plain) for (let f = 1; f <= 5; f++) assert.equal(itemOdds(i, f) > 0, f <= 2, `${i.id} ${f}F`);
  for (let seed = 1; seed <= 60; seed++) {
    const s = createGame(seed, { startFloor: 3 + (seed % 3) });
    assert.ok(!s.items.some((it) => plain.some((i) => i.id === it.kind)), `seed ${seed}`);
  }
});
