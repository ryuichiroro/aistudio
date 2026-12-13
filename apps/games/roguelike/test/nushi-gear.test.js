// ぬしの装備と、ぬしが道をふさがないこと（GD 53 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { createMonster } from "../src/core/monster.js";
import { makeNushi } from "../src/core/nushi.js";
import { enlarge } from "../src/core/units.js";
import { distance, sizeOf } from "../src/core/body.js";
import { rollItemKind } from "../src/core/item-place.js";
import { ITEMS } from "../src/data/items.js";
import { LINEAGES } from "../src/data/lineages.js";
import { NUSHI_GEAR } from "../src/data/nushi-gear.js";
import { SPECIES } from "../src/data/monsters.js";
import { BIG_SIZE } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @param {string[]} rows @param {{ x: number, y: number, w: number, h: number }[]} rooms @param {number} x @param {number} y @param {string} [species] */
function withNushi(rows, rooms, x, y, species = "mokori") {
  const s = fromAscii(rows, { rooms });
  const n = createMonster(createRng(5), { id: 9, species, level: 1, x, y });
  makeNushi(n, 0);
  s.monsters = [n];
  assert.ok(enlarge(s, n));
  s.player.hp = 999;
  return s;
}

test("系統ごとに 1 つの装備があり、床には出ない", () => {
  assert.deepEqual(Object.keys(NUSHI_GEAR).sort(), LINEAGES.map((l) => l.id).sort());
  const ids = new Set(Object.values(NUSHI_GEAR).map((g) => g.id));
  assert.equal(ids.size, LINEAGES.length);
  for (const id of ids) assert.ok(ITEMS.some((i) => i.id === id));
  const rng = createRng(1);
  for (let i = 0; i < 20000; i++) assert.ok(!ids.has(rollItemKind(rng, 5)));
});

test("ぬしを倒すと、その系統の装備を必ず落とす。ふつうの敵は落とさない", () => {
  const rows = ["########", "#@.....#", "#......#", "#......#", "########"];
  for (const lineage of LINEAGES) {
    const species = SPECIES.find((x) => x.lineage === lineage.id && !x.boss && !x.unique);
    assert.ok(species, lineage.id);
    for (const nushi of [true, false]) {
      let s = withNushi(rows, [{ x: 1, y: 1, w: 6, h: 3 }], 2, 1, species.id);
      if (!nushi) delete s.monsters[0].nushi;
      s.monsters[0].hp = 1;
      s.monsters[0].sleep = 99;
      for (let i = 0; i < 30 && s.monsters.length > 0; i++) s = reduce(s, { type: "attack", id: 9 });
      assert.equal(s.monsters.length, 0, species.id);
      assert.deepEqual(s.items.map((it) => it.kind), nushi ? [NUSHI_GEAR[/** @type {keyof typeof NUSHI_GEAR} */ (lineage.id)].id] : []);
    }
  }
});

test("主人公が通路にいる間、ぬしは入口をあける。中へ入ると襲ってくる", () => {
  const rows = ["###########", "#.....#####", "#.....#####", "#........@#", "#.....#####", "#.....#####", "###########"];
  let s = withNushi(rows, [{ x: 1, y: 1, w: 5, h: 5 }], 4, 3);
  for (let i = 0; i < 12; i++) {
    s = reduce(s, { type: "wait" });
    if (i > 2) assert.ok(distance(s.monsters[0], { x: 6, y: 3 }) > 1, `ターン ${i}`);
    assert.equal(sizeOf(s.monsters[0]), BIG_SIZE);
  }
  for (let i = 0; i < 4; i++) s = reduce(s, { type: "move", dir: "w" });
  assert.equal(s.player.x, 5, "入口を通って中へ入れる");
  const hp = s.player.hp;
  for (let i = 0; i < 12; i++) s = reduce(s, { type: "wait" });
  assert.ok(s.player.hp < hp, "中では戦う");
});
