// 能力アップ・ダウンの重ねがけ（GD 63 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { addBoost, addBuff, stackRates, tickBoost, tickBuff, wantsBuff } from "../src/core/buffs.js";
import { boosted, playerPower } from "../src/core/effective.js";
import { BUFF_STACK } from "../src/data/rules.js";
import { itemById } from "../src/data/items.js";
import { skillById } from "../src/data/skills.js";
import { effectTip, unitEffects } from "../src/ui/effects.js";
import { fromAscii } from "./helpers.js";

const up = (/** @type {number} */ atk, /** @type {number} */ def, /** @type {number} */ turns) => ({ atk, def, turns });
const scene = () => fromAscii(["########", "#M@....#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });

test("上がる分は足し算、下がるものは掛け算。上限と下限がある", () => {
  assert.equal(stackRates([]), 1);
  assert.equal(stackRates([1.3, 1.5]), 1.8);
  assert.equal(stackRates([0.6, 0.6]), 0.36);
  assert.equal(stackRates([1.5, 0.6]), 0.9);
  assert.equal(stackRates([2, 2, 2]), BUFF_STACK.max);
  assert.equal(stackRates([0.5, 0.5, 0.5]), BUFF_STACK.min);
});

test("かけた分は消えず、残りターンは別々に数えて、短いものから切れる", () => {
  const u = { buff: /** @type {import("../src/core/skills.js").Buff | null} */ (null) };
  addBuff(u, up(1.3, 1, 2));
  assert.deepEqual(u.buff, up(1.3, 1, 2));
  addBuff(u, up(1, 1.5, 3));
  addBuff(u, up(1.5, 1, 4));
  assert.deepEqual([u.buff?.atk, u.buff?.def, u.buff?.turns], [1.8, 1.5, 4]);
  const seen = [];
  for (let i = 0; i < 4; i++) { u.buff = tickBuff(u.buff); seen.push(u.buff && [u.buff.atk, u.buff.def, u.buff.turns]); }
  assert.deepEqual(seen, [[1.8, 1.5, 3], [1.5, 1.5, 2], [1.5, 1, 1], null]);
});

test("奮い立ちも重なり、上限は 2 倍。切れたら 1 本分に戻る", () => {
  const two = addBoost({ turns: 1, rate: 1.5 }, { turns: 3, rate: 1.5 });
  assert.equal(two?.rate, 2);
  assert.equal(addBoost(two, { turns: 3, rate: 1.5 })?.rate, BUFF_STACK.boostMax);
  assert.deepEqual(tickBoost(two), { turns: 2, rate: 1.5 });
  assert.equal(tickBoost({ turns: 1, rate: 1.5 }), null);
});

test("スキル・香を続けて使っても前の効果が残る。香は残りターンを変えない", () => {
  let s = scene();
  s.player.skills = [{ id: "rally", cd: 0 }, { id: "bulwark", cd: 0 }];
  s.inventory = ["hardincense", "incense", "incense"];
  const base = playerPower(s);
  s = reduce(s, { type: "skill", slot: 0 });
  s = reduce(s, { type: "skill", slot: 1 });
  s = reduce(s, { type: "use", index: 0 });
  assert.deepEqual([s.player.buff?.atk, s.player.buff?.def], [1.3, 1.9]);
  assert.equal(playerPower(s).atk, Math.floor(base.atk * 1.3));
  assert.equal(playerPower(s).def, Math.floor(base.def * 1.9));
  const turns = Object.fromEntries(unitEffects(s, s.player).map((e) => [`${e.id}${e.amount}`, e.turns]));
  const left = (/** @type {number | undefined} */ n, /** @type {number} */ passed) => (n ?? 0) - passed;
  assert.deepEqual(turns, { "atkUp1.3": left(skillById("rally").turns, 3), "defUp1.4": left(skillById("bulwark").turns, 2), "defUp1.5": left(itemById("hardincense").turns, 1) });
  assert.match(effectTip(unitEffects(s, s.player)[1]), /合計 1.9 倍/);
  s = reduce(reduce(s, { type: "use", index: 0 }), { type: "use", index: 0 });
  assert.equal(boosted(s, 10), 20);
  assert.equal(unitEffects(s, s.allies[0]).filter((e) => e.id === "boost").length, 2);
});

test("AI は、まだ上がっていない能力だけを上げる", () => {
  const [rally, shell] = ["rally", "shell"].map(skillById);
  assert.ok(wantsBuff({ buff: null }, rally));
  assert.ok(!wantsBuff({ buff: up(1.5, 1, 3) }, rally));
  assert.ok(wantsBuff({ buff: up(1.5, 1, 3) }, shell));
  assert.ok(wantsBuff({ buff: up(0.6, 1, 3) }, rally), "下げられていれば上げ直す");
});
