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
import { isSavedGame } from "../src/core/save.js";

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
