// 図鑑の武器・防具・装飾・アイテム（GD 69 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyDex, isDex, updateDex } from "../src/core/dex.js";
import { hasItem, itemProgress, itemsIn } from "../src/core/dex-items.js";
import { ITEMS } from "../src/data/items.js";
import { fromAscii } from "./helpers.js";

const room = () => fromAscii(["#####", "#M@.#", "#####"]);

test("持っているものと、自分・仲間が着けているものを「手に入れた」に記録する", () => {
  const s = room();
  s.inventory = ["herb", "herb"];
  s.player.equipment.weapon = "club";
  s.allies[0].equipment.armor = "vest";
  const dex = updateDex(emptyDex(), s, s);
  assert.deepEqual([...(dex.items ?? [])].sort(), ["club", "herb", "vest"]);
  assert.equal(updateDex(dex, s, s), dex, "増えなければ同じ図鑑を返す");
  const empty = room();
  empty.inventory = [];
  assert.ok(hasItem(updateDex(dex, empty, empty), "herb"), "手放しても残る");
});

test("その手で使い切ったものも記録し、床にあるだけのものは記録しない", () => {
  const prev = room();
  prev.inventory = ["bread"];
  const next = { ...room(), inventory: [], items: [{ kind: "fruit", x: 3, y: 1 }] };
  const dex = updateDex(emptyDex(), prev, next);
  assert.deepEqual([hasItem(dex, "bread"), hasItem(dex, "fruit")], [true, false]);
});

test("前の版の記録（items なし）はそのまま読め、形の違う items は読まない", () => {
  assert.equal(isDex({ species: {}, bosses: {} }), true);
  assert.equal(isDex({ species: {}, bosses: {}, items: ["herb"] }), true);
  assert.equal(isDex({ species: {}, bosses: {}, items: [1] }), false);
  assert.equal(hasItem(emptyDex(), "herb"), false);
});

test("分類: すべてのアイテムがどれか 1 つに入り、達成率は分類ごとに数える", () => {
  const groups = /** @type {const} */ (["weapon", "armor", "accessory", "item"]);
  assert.deepEqual(groups.flatMap((g) => itemsIn(g).map((i) => i.id)).sort(), ITEMS.map((i) => i.id).sort());
  const dex = { ...emptyDex(), items: ["club", "herb"] };
  assert.deepEqual(groups.map((g) => itemProgress(dex, g).seen), [1, 0, 0, 1]);
  assert.equal(itemProgress(dex, "weapon").total, itemsIn("weapon").length);
});
