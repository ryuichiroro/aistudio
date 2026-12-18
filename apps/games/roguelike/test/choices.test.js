import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { fromAscii } from "./helpers.js";
import { currentChoice, queueClass } from "../src/core/choices.js";
import { rollRecruit } from "../src/core/allies.js";
import { reduce } from "../src/core/reduce.js";
import { expForNext, gainExp, allyGainExp } from "../src/core/progress.js";
import { startChoice } from "../src/core/level-choice.js";
import { PASSIVE_FINDS } from "../src/data/passives.js";
import { isSavedGame, resumeChoices } from "../src/core/save.js";
import { nextAllyPick } from "../src/core/ally-class.js";
import { allyLearn } from "../src/core/skills.js";
import { LEARNSETS, HERO_SKILLS } from "../src/data/skills.js";

test("ネイシは Lv3 で見送り、Lv5 はいやしの息を含む 2 択、Lv7 は種族の 2 択", () => {
  for (const level of [3, 5, 7]) {
    const s = fromAscii(["######", "#@MM.#", "######"]);
    const [a, b] = s.allies;
    a.species = "neishi";
    a.level = level;
    a.skills = LEARNSETS.neishi.learn.filter(c => c.level <= 3).map(c => ({ id: c.id, cd: 0 }));
    const before = structuredClone(a.skills);
    const rng = { ...createRng(7), chance: () => true };
    allyLearn(s, rng, a, level, "ネイシ");
    assert.deepEqual(a.skills, before);
    if (level === 3) {
      assert.ok(!s.allyPick && !a.picks);
      a.picks = b.picks = 1;
      b.level = 9;
      nextAllyPick(s);
      assert.equal(s.allyPick?.who, b.id);
      assert.equal(a.picks, undefined);
    } else {
      const pick = s.allyPick;
      assert.ok(pick?.kind === "skill");
      if (level === 5) assert.ok(pick.options.includes("soothe"));
      else assert.deepEqual(new Set(pick.options), new Set(LEARNSETS.neishi.learn.filter(c => c.level > 3).map(c => c.id)));
      assert.equal(new Set(pick.options).size, 2);
      assert.equal(pick.options.length, 2);
    }
  }
});

test("補充解禁前の残り1技は自動習得せず次の仲間へ進む", () => {
  const s = fromAscii(["######", "#@MM.#", "######"]);
  const [a, b] = s.allies;
  a.level = 3;
  a.skills = ["nMokori", "wildcharge"].map(id => ({ id, cd: 0 }));
  const before = structuredClone(a.skills);
  allyLearn(s, { ...createRng(9), chance: () => true }, a, a.level, "モコリ");
  assert.ok(!s.allyPick && !a.picks);
  assert.deepEqual(a.skills, before);
  a.picks = b.picks = 1;
  b.level = 9;
  nextAllyPick(s);
  assert.equal(s.allyPick?.who, b.id);
  assert.equal(a.picks, undefined);
});

test("主人公の未習得が 0・1 技なら自動で覚えず階段へ進む。旧セーブの 1 択も見送って授けの石へ進む", () => {
  for (const remaining of [0, 1]) {
    const s = fromAscii(["#####", "#@M.#", "#####"]);
    s.stairsPrompt = true;
    const pool = HERO_SKILLS.learn.filter(c => c.level <= 2);
    s.player.skills = pool.slice(remaining).map(c => ({ id: c.id, cd: 0 }));
    const before = structuredClone(s.player.skills);
    startChoice(s, createRng(3), 2);
    assert.equal(currentChoice(s), "stairs");
    s.allyPick = { who: s.allies[0].id, kind: "skill", options: ["soothe"] };
    s.allies[0].picks = 1;
    s.levelChoice = { level: 2, options: [{ kind: "skill", id: pool[0].id }], pending: [2, PASSIVE_FINDS.level] };
    s.checkpoint = structuredClone(s);
    resumeChoices(s);
    assert.equal(s.checkpoint.allyPick, null);
    assert.equal(s.checkpoint.levelChoice?.level, PASSIVE_FINDS.level);
    assert.equal(currentChoice(s), "choose");
    assert.equal(s.levelChoice?.level, PASSIVE_FINDS.level);
    assert.equal(s.allies[0].picks, undefined);
    assert.deepEqual(s.player.skills, before);
  }
});

test("同時の加入・クラス・連続Lv・授けの石・階段は先頭にだけ返答でき、保存しても重複しない", () => {
  let s = fromAscii(["########", "#@M.mm.#", "########"]);
  const rng = createRng(2);
  for (const enemy of s.monsters) {
    s.charm = true;
    rollRecruit(s, rng, enemy);
  }
  s.monsters = [];
  s.stairsPrompt = true;
  gainExp(s, rng, expForNext(2));
  startChoice(s, rng, PASSIVE_FINDS.level);
  const pick = { who: s.allies[0].id, kind: /** @type {const} */ ("class") };
  queueClass(s, pick);
  queueClass(s, pick);
  const saved = JSON.stringify(s);
  assert.ok(isSavedGame(JSON.parse(saved)));
  assert.equal(reduce(s, { type: "choose", index: 0 }), s);
  assert.equal(reduce(s, { type: "allyPick", index: null }), s);
  const initial = s;
  for (const kind of ["allyPick", "choose", "choose", "choose", "recruit", "allyPick", "recruit"]) {
    assert.equal(currentChoice(s), kind);
    assert.equal(reduce(s, { type: "wait" }), s);
    if (kind === "recruit") s = reduce(s, { type: "recruit", accept: s.recruits === initial.recruits });
    else if (kind === "allyPick") s = reduce(s, { type: "allyPick", index: 0 });
    else s = reduce(s, { type: "choose", index: 0 });
    assert.equal(s.turn, 0);
    s = JSON.parse(JSON.stringify(s));
  }
  assert.equal(JSON.stringify(initial), saved);
  assert.equal(s.player.passives?.length, 1);
  assert.equal(currentChoice(s), "stairs");
  s = reduce(s, { type: "stay" });
  assert.equal(currentChoice(s), null);
  assert.equal(reduce(s, { type: "wait" }).turn, 1);
});

test("同時に上がった仲間2体の習得と主人公の入れ替えを順に解決する", () => {
  let s = fromAscii(["######", "#@MM.#", "######"]);
  for (const a of s.allies) {
    a.species = "hotarubina";
    a.level = 8;
    a.skills = ["soothe", "clearwater"].map(id => ({ id, cd: 0 }));
    allyGainExp(s, createRng(1), a, expForNext(8) - a.exp);
  }
  s.player.skills = ["rockbreak", "needle", "shell", "whirl", "glare", "kinship"].map(id => ({ id, cd: 0 }));
  s.levelChoice = { level: 8, options: [{ kind: "skill", id: "allout" }], pending: [9] };
  for (const a of s.allies) {
    assert.equal(s.allyPick?.who, a.id);
    s = reduce(s, { type: "allyPick", index: null });
  }
  s = reduce(s, { type: "choose", index: 0 });
  assert.equal(currentChoice(s), "learn");
  assert.equal(reduce(s, { type: "choose", index: 0 }), s);
  s = reduce(s, { type: "learn", forget: null });
  assert.equal(currentChoice(s), "choose");
  assert.equal(s.levelChoice?.level, 9);
  s = reduce(s, { type: "choose", index: 0 });
  assert.equal(currentChoice(s), "learn");
  assert.equal(reduce(s, { type: "wait" }), s);
  assert.equal(currentChoice(reduce(s, { type: "learn", forget: 1 })), null);
});
