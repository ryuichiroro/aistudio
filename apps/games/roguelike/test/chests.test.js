// 宝箱（GD 108 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { createRng } from "@kit/rng";
import { rollGearKind } from "../src/core/item-place.js";
import { itemById } from "../src/data/items.js";
import { CHEST } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { createFx } from "../src/ui/fx.js";
import { cellNames } from "../src/ui/cell-names.js";
import { fromAscii } from "./helpers.js";

test("宝箱はたまに 1 つだけ、始まりの部屋と大物の部屋を避けて、空いた床に置かれる", () => {
  let found = 0;
  const n = 200;
  for (let seed = 1; seed <= n; seed++) {
    const s = createGame(seed, { startFloor: 1 + (seed % 5) });
    const chests = s.chests ?? [];
    assert.ok(chests.length <= 1);
    for (const c of chests) {
      found += 1;
      const inside = (/** @type {import("../src/core/dungeon.js").Room | null | undefined} */ r) => !!r && c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h;
      assert.equal(s.map.tiles[c.y * s.map.width + c.x], TILE.floor);
      assert.ok(!inside(s.midRoom) && !inside(s.bossRoom) && !inside(s.map.rooms.find((r) => s.player.x >= r.x && s.player.x < r.x + r.w && s.player.y >= r.y && s.player.y < r.y + r.h)));
      assert.ok(!s.items.some((it) => it.x === c.x && it.y === c.y));
    }
  }
  assert.ok(Math.abs(found / n - CHEST.chance) < 0.1, `${found}/${n}`);
});

test("乗ると開いて、近くの床に重ならずにアイテムが 3 つ飛び出し、宝箱は消える。ログと演出が出て、保存できる", () => {
  const s = { ...fromAscii(["######", "#@...#", "#....#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 2 }] }), chests: [{ x: 2, y: 1 }] };
  s.seen = s.seen.map(() => 1);
  assert.ok(cellNames(s, { x: 2, y: 1 }).some((t) => t.startsWith("宝箱")));
  const next = reduce(s, { type: "move", dir: "e" });
  assert.deepEqual(next.chests, []);
  assert.equal(next.items.length, CHEST.items);
  assert.equal(new Set(next.items.map((it) => `${it.x},${it.y}`)).size, CHEST.items);
  assert.ok(next.items.every((it) => !(it.x === next.player.x && it.y === next.player.y)));
  assert.ok(next.items.every((it) => itemById(it.kind).effect === "equip" && itemById(it.kind).rarity !== undefined));
  assert.match(next.log.join("\n"), /宝箱を開けた！/);
  assert.equal(s.chests.length, 1, "前の state は変わらない");
  const fx = createFx({ reduced: () => false });
  fx.play(next, 0, 1);
  assert.ok(fx.busy(10));
  const real = createGame(3);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify({ ...real, chests: [{ x: 1, y: 1 }] }))));
  assert.ok(!isSavedGame({ ...real, chests: [{ x: "a" }] }));
});

test("どの宝箱にも、レジェンダリー以上が 1 つは入っている（GD 149 章）", () => {
  const base = fromAscii(["######", "#@...#", "#....#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 2 }] });
  for (let seed = 1; seed <= 300; seed++) {
    const next = reduce({ ...base, rngState: seed * 101, floor: 1 + (seed % 5), chests: [{ x: 2, y: 1 }] }, { type: "move", dir: "e" });
    assert.equal(next.items.length, CHEST.items);
    assert.ok(next.items.some((it) => ["legendary", "epic"].includes(itemById(it.kind).rarity ?? "")), `seed ${seed}`);
  }
});

test("宝箱の中身はレア以上の装備だけで、重ならない。ぬしの装備は出ない。深い階ほど高いレア度が出やすい（GD 126 章）", () => {
  const high = [1, 5].map((floor) => {
    let n = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const rng = createRng(seed);
      /** @type {string[]} */
      const kinds = [];
      for (let i = 0; i < CHEST.items; i++) kinds.push(rollGearKind(rng, floor, kinds));
      assert.equal(new Set(kinds).size, CHEST.items);
      for (const item of kinds.map(itemById)) {
        assert.ok(item.effect === "equip" && item.rarity !== undefined && item.weight > 0, item.id);
        if (item.rarity !== "rare") n += 1;
      }
    }
    return n;
  });
  assert.ok(high[1] > high[0] * 1.4, `${high}`);
});
