// 最初の技（GD 223 章）: 必ず選ぶ・シードで決まる・使い方が違う・中断と前の途中セーブ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { intoDungeon } from "../src/core/new-game.js";
import { lockClasses } from "../src/core/class-lock.js";
import { startWithStock } from "../src/core/expeditions.js";
import { choosingFirstSkill, firstRoleOf, firstSkillChoice } from "../src/core/first-skill.js";
import { FIRST_SKILL } from "../src/data/first-skill.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { createRunSave } from "../src/input/run-save.js";
import { decide } from "../scripts/bot.js";
import { readStart } from "../src/start.js";

/** @typedef {import("../src/core/reduce.js").Action} Action */

function memory() {
  /** @type {Record<string, string>} */
  const data = {};
  return { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; }, removeItem: (/** @type {string} */ k) => { delete data[k]; } };
}
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919);

test("新しい冒険は、技を 1 つ選ぶまで始まらない。選ぶと 1 つだけ覚え、ターンは進まない", () => {
  const s = readStart("").newGame(12);
  assert.ok(choosingFirstSkill(s));
  const others = /** @type {Action[]} */ ([
    { type: "wait" }, { type: "attack", dir: "e" }, { type: "use", index: 0 }, { type: "descend" }, { type: "stay" }, { type: "rest" }, { type: "learn", forget: null }, { type: "allyPick", index: null },
    { type: "choose", index: -1 }, { type: "choose", index: FIRST_SKILL.choices }, ...["n", "e", "s", "w"].map((dir) => ({ type: "move", dir })),
  ]);
  for (const action of others) assert.equal(reduce(s, action), s, JSON.stringify(action));
  s.levelChoice?.options.forEach((option, index) => {
    const next = reduce(s, { type: "choose", index });
    assert.deepEqual([next.player.skills, next.levelChoice, next.turn], [[{ id: option.id, cd: 0 }], null, 0]);
    assert.notEqual(reduce(next, { type: "wait" }), next, "選んだら動ける");
  });
});

test("候補はシードで決まり、3 つとも使い方が違う。どの候補も、早い Lv で覚える今ある技", () => {
  const sets = new Set();
  for (const seed of SEEDS) {
    const { options } = firstSkillChoice(seed);
    assert.deepEqual(firstSkillChoice(seed).options, options);
    assert.deepEqual(createGame(seed).levelChoice?.options, options);
    assert.equal(new Set(options.map((o) => firstRoleOf(o.id))).size, FIRST_SKILL.choices);
    sets.add(options.map((o) => o.id).join());
  }
  assert.ok(sets.size > 5, "冒険ごとに変わる");
  const kinds = /** @type {const} */ ({ strong: ["strike"], around: ["area"], far: ["ranged"], control: ["strike"] });
  for (const role of FIRST_SKILL.roles) for (const id of role.skills) {
    assert.ok((HERO_SKILLS.learn.find((l) => l.id === id)?.level ?? 99) <= 4, id);
    assert.ok((skillById(id).power ?? 0) <= 1.6, id);
    assert.ok(/** @type {readonly string[]} */ (kinds[role.id]).includes(skillById(id).kind), id);
  }
});

test("ダンジョンを選んでも、ストックの仲間と出発しても、最初の技を選べる", () => {
  const entry = { id: 1, species: "mokori", level: 6, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, shiny: false, name: "" };
  for (const role of /** @type {const} */ (["tank", null])) {
    const s = startWithStock(intoDungeon(role ? createGame(5) : lockClasses(createGame(5)), "hard"), /** @type {any} */ (entry), role, 1);
    assert.equal(s.allies.length, 1);
    assert.ok(choosingFirstSkill(s));
    const next = reduce(s, { type: "choose", index: 1 });
    assert.deepEqual([next.player.skills.length, next.allies.length, next.levelChoice], [1, 1, null]);
  }
});

test("選ぶ途中で中断しても、再開すると同じ 3 つから選べる", () => {
  const storage = memory();
  const s = createGame(77);
  createRunSave(true, storage).save(s, []);
  const { saved } = createRunSave(true, storage).load();
  assert.ok(saved);
  assert.deepEqual(saved.levelChoice, s.levelChoice);
  assert.equal(reduce(saved, { type: "choose", index: 2 }).player.skills[0].id, s.levelChoice?.options[2].id);
});

test("今ある途中セーブは、技がなくても選ぶ画面を出さずに続きから遊べる", () => {
  const { levelChoice: _, ...old } = createGame(77);
  const storage = memory();
  createRunSave(true, storage).save(old, []);
  const { saved } = createRunSave(true, storage).load();
  assert.ok(saved && !choosingFirstSkill(saved));
  assert.equal(saved.player.skills.length, 0);
  assert.equal(reduce(saved, { type: "wait" }).turn, 1);
});

test("自動プレイは技選びで止まらない", () => {
  const s = createGame(3);
  const next = reduce(s, decide(s));
  assert.equal(next.player.skills.length, 1);
  assert.notEqual(reduce(next, decide(next)), next);
});
