// 入れ替えでお別れした仲間の装備の引き継ぎ（GD 156 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { allyPower } from "../src/core/effective.js";
import { emptyEquipment, inheritEquipment } from "../src/core/equipment.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };
const FULL = ["#########", "#MUK....#", "#..@m...#", "#.......#", "#########"];

/** @returns {GameState} 満員で入れ替えの申し出が出た直後 */
function offering() {
  for (let r = 1; r < 1000; r++) {
    const s = fromAscii(FULL, { ...ROOM, rngState: r, ivs: 9 });
    s.monsters[0].hp = 1;
    const after = reduce(s, { type: "move", dir: "e" });
    if (after.offer) return after;
  }
  throw new Error("申し出が出ない");
}

test("入れ替え: お別れした仲間の装備は新しい仲間が着け、持ち物は増えない。HP は装備込みで満タン", () => {
  const s = offering();
  const gone = s.allies[1];
  gone.equipment = { ...emptyEquipment(), weapon: "dagger", armor: "vest" };
  const after = reduce(s, { type: "recruit", accept: true, replace: gone.id });
  const fresh = after.allies.at(-1);
  assert.ok(fresh);
  assert.deepEqual([fresh.equipment.weapon, fresh.equipment.armor, fresh.equipment.accessory], ["dagger", "vest", null]);
  assert.deepEqual(after.inventory, s.inventory);
  assert.equal(fresh.hp, allyPower(fresh).hp);
  assert.equal(s.allies[1].equipment.weapon, "dagger", "入力 state は変えない");
});

test("引き継ぎ: 着けられない装備だけ持ち物へ戻し、いっぱいなら足元に置く", () => {
  const s = offering();
  const from = { equipment: { ...emptyEquipment(), weapon: "dagger", armor: "vest" } };
  const to = { equipment: emptyEquipment() };
  const noArmor = (/** @type {string} */ kind) => kind !== "vest";
  const roomy = structuredClone(s);
  inheritEquipment(roomy, from, to, noArmor);
  assert.deepEqual([to.equipment.weapon, to.equipment.armor], ["dagger", null]);
  assert.deepEqual(from.equipment, emptyEquipment());
  assert.deepEqual(roomy.inventory, [...s.inventory, "vest"]);

  const full = { ...structuredClone(s), inventory: new Array(INVENTORY_MAX).fill("dagger"), counts: [] };
  const from2 = { equipment: { ...emptyEquipment(), weapon: "club", armor: "vest" } };
  const to2 = { equipment: emptyEquipment() };
  inheritEquipment(full, from2, to2, noArmor);
  assert.equal(to2.equipment.weapon, "club");
  assert.equal(full.inventory.length, INVENTORY_MAX);
  assert.deepEqual(full.items.at(-1), { kind: "vest", x: s.player.x, y: s.player.y });
});

test("引き継ぎ: 新しい仲間の同じ枠が埋まっていれば、その装備は持ち物へ", () => {
  const s = structuredClone(offering());
  const from = { equipment: { ...emptyEquipment(), weapon: "dagger" } };
  const to = { equipment: { ...emptyEquipment(), weapon: "club" } };
  inheritEquipment(s, from, to);
  assert.equal(to.equipment.weapon, "club");
  assert.equal(s.inventory.at(-1), "dagger");
});
