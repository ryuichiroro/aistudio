// 拾うときにその場で装備（GD 42 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { backToMenu, footOptions } from "../src/input/foot.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** @param {string} kind @param {string[]} inventory @param {string | null} [weapon] */
function on(kind, inventory, weapon = null) {
  const s = fromAscii(["######", "#@...#", "######"]);
  s.items = [{ kind, x: 1, y: 1 }];
  s.inventory = inventory;
  s.player.equipment.weapon = weapon;
  return s;
}
const full = () => new Array(INVENTORY_MAX).fill("herb");
const ASKED = /** @type {const} */ ({ step: "menu", cursor: 0, asked: true });
const MENU = /** @type {const} */ ({ step: "menu", cursor: 0 });

test("装備する: ターンを使わずに着け、外した品は持ち物に入る", () => {
  const s = on("dagger", ["herb"], "club");
  const after = reduce(s, { type: "wear" });
  assert.deepEqual([after.player.equipment.weapon, after.inventory, after.items, after.turn], ["dagger", ["herb", "club"], [], s.turn]);
  assert.deepEqual([s.player.equipment.weapon, s.items.length], ["club", 1], "もとの state は変わらない");
  assert.deepEqual(reduce(on("dagger", []), { type: "wear" }).inventory, []);
});

test("装備する: 持ち物がいっぱいなら外した品は足元に。枠が空いていればそのまま着ける", () => {
  const swapped = reduce(on("dagger", full(), "club"), { type: "wear" });
  assert.deepEqual([swapped.player.equipment.weapon, swapped.inventory, swapped.items], ["dagger", full(), [{ kind: "club", x: 1, y: 1 }]]);
  const empty = reduce(on("dagger", full()), { type: "wear" });
  assert.deepEqual([empty.player.equipment.weapon, empty.inventory, empty.items], ["dagger", full(), []]);
});

test("装備する: 装備品でないもの・足元に何もないときは何もしない", () => {
  const bread = on("bread", []);
  assert.equal(reduce(bread, { type: "wear" }), bread);
  const none = { ...bread, items: [] };
  assert.equal(reduce(none, { type: "wear" }), none);
});

test("選択肢: 装備品のときだけ 2 番目に出る。いっぱいでも選べ、交換の一覧から戻ると「交換する」に合う", () => {
  for (const foot of [ASKED, MENU]) {
    for (const bag of [[], full()]) {
      const option = footOptions(on("dagger", bag), foot)[1];
      assert.deepEqual([option.action, option.disabled], [{ type: "wear" }, false]);
    }
    assert.ok(footOptions(on("bread", []), foot).every((o) => o.action?.type !== "wear"));
    const s = on("dagger", full());
    assert.ok(footOptions(s, foot)[backToMenu(s, { ...foot, step: "swap" }).cursor].next);
  }
});

test("付け外し: 眠っていてもターンは過ぎない。できたときだけ装備の音が鳴る", () => {
  const s = on("dagger", ["club"]);
  s.player.ail.sleep = 2;
  const worn = reduce(s, { type: "equip", index: 0, target: "player" });
  assert.deepEqual([worn.player.equipment.weapon, worn.turn, worn.player.ail.sleep], ["club", s.turn, 2]);
  const names = (/** @type {any} */ a, /** @type {any} */ b, /** @type {any} */ act) => soundCues(a, b, act, 1).map((c) => c.name);
  assert.deepEqual(names(s, worn, { type: "equip", index: 0, target: "player" }), ["equip"]);
  const stuck = on("herb", full(), "club");
  const act = /** @type {const} */ ({ type: "unequip", target: "player", slot: "weapon" });
  assert.deepEqual(names(stuck, reduce(stuck, act), act), [], "いっぱいで外せない");
});
