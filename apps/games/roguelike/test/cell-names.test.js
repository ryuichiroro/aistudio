import { test } from "node:test";
import assert from "node:assert/strict";
import { cellNames } from "../src/ui/cell-names.js";
import { decoAt } from "../src/ui/scenery.js";
import { THEMES } from "../src/data/themes/index.js";
import { itemById } from "../src/data/items.js";
import { speciesById } from "../src/data/monsters.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii } from "./helpers.js";

const room = [{ x: 1, y: 1, w: 6, h: 1 }];

test("広い通路の反対側にも敵・仲間・品の名前が出て、未探索の奥の品は出ない", () => {
  const s = fromAscii(["########", "#@.....#", "#..mM..#", "########"]);
  for (let x = 1; x <= 5; x++) s.seen[s.map.width + x] = 1;
  s.items.push({ x: 5, y: 2, kind: "herb" }, { x: 6, y: 2, kind: "herb" });
  assert.ok(cellNames(s, s.monsters[0]).includes(speciesById("mokori").name));
  assert.ok(cellNames(s, s.allies[0]).some(name => name.includes("仲間")));
  assert.ok(cellNames(s, s.items[0]).includes(itemById("herb").name));
  assert.deepEqual(cellNames(s, s.items[1]), []);
});

test("見えているマス: 敵・仲間・アイテム・階段の名前。主人公と何もない床は出さない", () => {
  const s = fromAscii(["########", "#@mM..>#", "########"], { rooms: room });
  s.items.push({ x: 4, y: 1, kind: "herb" });
  assert.deepEqual(cellNames(s, { x: 2, y: 1 }), [speciesById("mokori").name]);
  assert.deepEqual(cellNames(s, { x: 3, y: 1 }), [`${speciesById("mokori").name}（仲間）`]);
  assert.deepEqual(cellNames(s, { x: 4, y: 1 }), [itemById("herb").name]);
  assert.deepEqual(cellNames(s, { x: 6, y: 1 }), ["下への階段"]);
  assert.deepEqual(cellNames(s, { x: 1, y: 1 }), []);
  assert.deepEqual(cellNames(s, { x: 99, y: 1 }), [], "マップの外");
});

test("見えていないマス: 見たことがあれば階段だけ、見たことがなければ何も出さない", () => {
  const s = fromAscii(["##########", "#@#.m.>..#", "##########"], { rooms: [{ x: 1, y: 1, w: 1, h: 1 }, { x: 3, y: 1, w: 6, h: 1 }] });
  s.items.push({ x: 5, y: 1, kind: "herb" });
  s.seen = s.seen.map(() => 0);
  assert.deepEqual(cellNames(s, { x: 6, y: 1 }), []);
  for (const x of [4, 5, 6]) s.seen[1 * s.map.width + x] = 1;
  assert.deepEqual(cellNames(s, { x: 4, y: 1 }), [], "見えない敵は出さない");
  assert.deepEqual(cellNames(s, { x: 5, y: 1 }), [], "見えないアイテムは出さない");
  assert.deepEqual(cellNames(s, { x: 6, y: 1 }), ["下への階段"]);
});

test("飾り: 描く飾りと同じものの名前。全景色の飾りに名前がある", () => {
  for (const t of THEMES) for (const d of t.decos) assert.ok(d.label && d.label !== d.name, `${t.id}/${d.name}`);
  const s = fromAscii(["##########", "#@.......#", "##########"], { rooms: [{ x: 1, y: 1, w: 8, h: 1 }] });
  s.map.tiles[1 * s.map.width + 3] = TILE.block;
  const block = decoAt(s.theme, TILE.block, 3, 1);
  assert.ok(block?.block);
  assert.deepEqual(cellNames(s, { x: 3, y: 1 }), [block.label]);
  let found = 0;
  for (let x = 0; x < 400 && found === 0; x++) { // 床に散らした飾りが選ばれるマスを探す
    const d = decoAt(s.theme, TILE.floor, x, 50);
    if (d) { assert.equal(d.block, false); found += 1; }
  }
  assert.equal(found, 1);
  s.bossRoom = { x: 1, y: 1, w: 8, h: 1 };
  assert.deepEqual(cellNames(s, { x: 3, y: 1 }), [], "ボス部屋では飾りを出さない");
});
