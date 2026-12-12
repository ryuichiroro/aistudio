import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { playerPower, allyPower, partySpecial } from "../src/core/effective.js";
import { playerStats } from "../src/core/stats.js";
import { monsterStats } from "../src/core/monster.js";
import { tickSurvival } from "../src/core/survival.js";
import { INVENTORY_MAX, SATIETY } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROWS = ["########", "#@M....#", "#......#", "########"];
const ROOM = { rooms: [{ x: 1, y: 1, w: 6, h: 2 }] };

/** @param {string[]} kinds @returns {GameState} */
function setup(kinds) {
  const s = fromAscii(ROWS, ROOM);
  s.inventory = kinds;
  return s;
}

test("装備すると能力値に補正が入り、持ち物から消える。外すと戻る。どちらもターンを使わない", () => {
  const s = setup(["herb", "club"]);
  const on = reduce(s, { type: "equip", index: 1, target: "player" });
  assert.equal(on.player.equipment.weapon, "club");
  assert.equal(playerPower(on).atk, playerStats(1).atk + 3);
  assert.deepEqual(on.inventory, ["herb"]);
  assert.deepEqual([on.turn, on.rngState, on.monsters], [0, s.rngState, s.monsters], "敵も乱数も動かない");
  const off = reduce(on, { type: "unequip", target: "player", slot: "weapon" });
  assert.equal(off.player.equipment.weapon, null);
  assert.equal(playerPower(off).atk, playerStats(1).atk);
  assert.deepEqual(off.inventory, ["herb", "club"]);
  assert.equal(off.turn, 0);
});

test("防具は防御に補正が入る。仲間にも装備できる", () => {
  const s = setup(["scale"]);
  const on = reduce(s, { type: "equip", index: 0, target: s.allies[0].id });
  assert.equal(on.allies[0].equipment.armor, "scale");
  assert.equal(allyPower(on.allies[0]).def, monsterStats(on.allies[0]).def + 6);
  assert.equal(playerPower(on).def, playerStats(1).def);
});

test("付け替え: 外した品が持ち物の、選んだ品があった位置に入る", () => {
  const s = setup(["herb", "dagger", "bread"]);
  s.player.equipment.weapon = "club";
  const after = reduce(s, { type: "equip", index: 1, target: "player" });
  assert.equal(after.player.equipment.weapon, "dagger");
  assert.deepEqual(after.inventory, ["herb", "club", "bread"]);
});

test("持ち物がいっぱいなら外せない（ログだけ、ターンを使わない）", () => {
  const s = setup(new Array(INVENTORY_MAX).fill("herb"));
  s.player.equipment.weapon = "club";
  const after = reduce(s, { type: "unequip", target: "player", slot: "weapon" });
  assert.equal(after.player.equipment.weapon, "club");
  assert.equal(after.turn, 0);
  assert.equal(after.rngState, s.rngState);
  assert.match(after.log.at(-1) ?? "", /外せない/);
});

test("無効な装備の操作は何も変えない", () => {
  const s = setup(["herb", "club"]);
  assert.equal(reduce(s, { type: "equip", index: 0, target: "player" }), s, "装備品でない");
  assert.equal(reduce(s, { type: "equip", index: 1, target: 999 }), s, "いない仲間");
  assert.equal(reduce(s, { type: "unequip", target: "player", slot: "weapon" }), s, "何も着けていない");
});

test("お別れで装備が持ち物に戻る。いっぱいなら足元、足元が埋まっていれば近くの床", () => {
  const s = setup([]);
  s.allies[0].equipment = { weapon: "club", armor: "vest", accessory: null };
  const back = reduce(s, { type: "farewell", id: s.allies[0].id });
  assert.deepEqual(back.inventory, ["club", "vest"]);
  const full = { ...s, inventory: new Array(INVENTORY_MAX).fill("herb"), items: [] };
  const dropped = reduce(full, { type: "farewell", id: s.allies[0].id });
  assert.deepEqual(dropped.items[0], { kind: "club", x: 1, y: 1 }, "足元");
  assert.equal(dropped.items.length, 2);
  assert.notDeepEqual([dropped.items[1].x, dropped.items[1].y], [1, 1], "埋まっていれば近く");
  assert.equal(dropped.map.tiles[dropped.items[1].y * dropped.map.width + dropped.items[1].x], 1);
});

test("倒れた仲間の装備は墓のそばに落ちる", () => {
  let s = fromAscii(["#########", "#@......#", "#....Mk.#", "#.......#", "#########"], { rooms: [{ x: 1, y: 1, w: 7, h: 3 }], level: 8 });
  s.allies[0].hp = 1;
  s.allies[0].level = 1;
  s.allies[0].equipment.weapon = "club";
  for (let i = 0; i < 20 && s.allies.length > 0; i++) s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp: 999 } };
  assert.equal(s.allies.length, 0);
  assert.ok(s.items.some((it) => it.kind === "club") && !s.inventory.includes("club"));
});

test("腹持ちの帯で満腹度の減りが半分、癒やしの腕輪で自然回復が 2 倍、絆の首飾りで仲間率が上がる", () => {
  const plain = setup([]);
  const sash = setup([]);
  sash.player.equipment.accessory = "sash";
  for (const s of [plain, sash]) for (let t = 1; t <= SATIETY.decayInterval * 4; t++) { s.turn = t; tickSurvival(s); }
  assert.equal(SATIETY.start - plain.player.satiety, 4);
  assert.equal(SATIETY.start - sash.player.satiety, 2);

  const slow = setup([]);
  const fast = setup([]);
  fast.allies[0].equipment.accessory = "bangle";
  for (const s of [slow, fast]) { s.allies[0].hp = 1; for (let t = 1; t <= 30; t++) { s.turn = t; tickSurvival(s); } }
  assert.ok(fast.allies[0].hp - 1 >= 2 * (slow.allies[0].hp - 1) - 1 && fast.allies[0].hp > slow.allies[0].hp);

  const s = setup([]);
  assert.equal(partySpecial(s, "recruit"), 0);
  s.allies[0].equipment.accessory = "pendant";
  assert.ok(Math.abs(partySpecial(s, "recruit") - 0.1) < 1e-9);
});
