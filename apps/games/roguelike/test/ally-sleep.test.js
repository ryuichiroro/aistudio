// 仲間は、眠っている敵を起こさない（GD 134 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyTurn } from "../src/core/ai.js";
import { allyAttack } from "../src/core/actions.js";
import { createMonster } from "../src/core/monster.js";
import { strikeWith } from "../src/core/skill-strike.js";
import { skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/monster.js").Ally} Ally */

/**
 * 仲間が x=2、敵が東に並ぶ state @param {string} row @param {string[]} [skills]
 */
function scene(row, skills = []) {
  const s = fromAscii(["########", row, "#......#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 2 }] });
  const ally = /** @type {Ally} */ ({ ...createMonster(createRng(2), { id: 90, species: "mokori", level: 10, x: 2, y: 1 }), exp: 0, regen: 0, hidden: 0, equipment: { weapon: null, armor: null, accessory: null }, useSkills: true, tactic: "together" });
  ally.skills = skills.map((id) => ({ id, cd: 0 }));
  s.allies = [ally];
  for (const m of s.monsters) m.hp = 9999;
  return { s, ally };
}
/** 仲間が 10 回動いたあとの、敵ごとの減った HP（sleep 番目の敵は眠ったまま） @param {string} row @param {string[]} skills @param {number[]} asleep */
function lost(row, skills, asleep) {
  const { s, ally } = scene(row, skills);
  for (let i = 0; i < 10; i++) {
    for (const k of asleep) s.monsters[k].ail.sleep = 3;
    for (const k of ally.skills) k.cd = 0;
    allyTurn(s, createRng(i + 1), ally, 0);
  }
  return { s, lost: s.monsters.map((m) => 9999 - m.hp) };
}

test("隣の眠った敵を、通常の攻撃でも攻撃のスキルでも打たない。起きていれば打つ", () => {
  for (const [row, skills] of /** @type {[string, string[]][]} */ ([["#@.m...#", []], ["#@.m...#", ["rockbreak"]], ["#@.mm..#", ["whirl"]], ["#@...m.#", ["windblade"]]])) {
    assert.ok(lost(row, skills, []).lost[0] > 0, `起きている ${skills}`);
    assert.ok(lost(row, skills, [0, 1].slice(0, row.split("m").length - 1)).lost.every((n) => n === 0), `眠っている ${skills}`);
  }
});

test("起きている敵がほかにいれば、そちらだけと戦う。状態異常のスキルは眠った敵にも使う", () => {
  const two = lost("#@.mm..#", [], [0]).lost;
  assert.equal(two[0], 0);
  assert.ok(two[1] > 0, "回り込んで奥の敵を打つ");
  const { s } = lost("#@.m...#", ["venom"], [0]);
  assert.ok(s.monsters[0].ail.poison > 0);
  assert.equal(s.monsters[0].ail.sleep, 3);
});

test("仲間の旋風の戟は、隣の眠った敵を巻きこまない", () => {
  const { s, ally } = scene("#@.m...#");
  s.monsters.push({ ...structuredClone(s.monsters[0]), id: 77, y: 2 });
  ally.equipment.weapon = "galehalberd";
  s.monsters[1].ail.sleep = 3;
  for (let i = 0; i < 5; i++) allyAttack(s, createRng(i + 1), ally, 0);
  assert.ok(s.monsters[0].hp < 9999);
  assert.equal(s.monsters[1].hp, 9999);
});

test("足払いで足を止めれば、氷の大槍の決め技になる", () => {
  const { s } = scene("#@m....#");
  strikeWith(s, createRng(1), s.player, s.monsters[0], skillById("legsweep"), false);
  assert.equal(s.monsters[0].ail.bind, skillById("legsweep").turns);
  strikeWith(s, createRng(1), s.player, s.monsters[0], skillById("frostlance"), false);
  assert.match(s.log.join("\n"), /氷の大槍がよく効いた/);
});
