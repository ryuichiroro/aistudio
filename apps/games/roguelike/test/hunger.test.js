// 満腹度の警告（GD 67 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { tickSurvival } from "../src/core/survival.js";
import { monsterName } from "../src/core/monster.js";
import { SATIETY } from "../src/data/rules.js";
import { SFX } from "../src/data/sound.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** 満腹度が to に減るところ @param {number} to @param {string[]} [inventory] @param {boolean} [alone] */
function drop(to, inventory = [], alone = false) {
  const s = fromAscii(["#####", "#M@.#", "#####"]);
  if (alone) s.allies = [];
  s.inventory = inventory;
  s.turn = SATIETY.decayInterval;
  s.player.satiety = to + 1;
  s.log = [];
  tickSurvival(s);
  return s;
}

test("20・10% を切ったとき・0 で 1 回ずつ知らせ、音も鳴る。ほかの値では知らせない", () => {
  const levels = Array.from({ length: 30 }, (_, n) => n).flatMap((n) => drop(n).events.flatMap((e) => (e.kind === "hunger" ? [[n, e.level]] : [])));
  assert.deepEqual(levels, [[0, "starving"], [9, "famished"], [20, "hungry"]]);
  const s = drop(9);
  assert.ok(soundCues(s, s, { type: "wait" }, 1).some((c) => c.name === "hunger"));
  assert.ok(SFX.hunger.length > 0);
});

test("10% を切ると、持っている食べ物と、仲間を食べる話を出す", () => {
  const s = drop(9, ["herb", "bread"]);
  assert.match(s.log[0], /持っている保存パンを食べよう/);
  assert.ok(s.log[1].includes(`${monsterName(s.allies[0])}が、おいしそうに見えてきた`));
  assert.equal(drop(9).log.length, 2);
  assert.ok(!drop(9).log[0].includes("持っている"));
  const alone = drop(9, [], true);
  assert.deepEqual([alone.log.length, alone.log[0].includes("食べ物を探さないと")], [1, true]);
});
