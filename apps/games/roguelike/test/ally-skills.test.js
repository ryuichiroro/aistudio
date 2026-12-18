import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { ALLY_SKILLS, ALLY_SKILL_LEVEL } from "../src/data/ally-skills.js";
import { CLASSES, CLASS_RULES } from "../src/data/classes.js";
import { SPECIES } from "../src/data/monsters.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { SUPPORT_LEARNSETS } from "../src/data/supporters.js";
import { skillCandidates } from "../src/core/ally-class.js";
import { allyLearn } from "../src/core/skills.js";
import { trySkill } from "../src/core/skill-ai.js";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { fromAscii } from "./helpers.js";

test("全149種×3クラスでLv4以降の空き枠を2択で埋められ、固定技と種族の候補を保つ", () => {
  const rng = createRng(45);
  const all = SPECIES.filter(sp => !sp.boss);
  assert.equal(all.length, 149);
  for (const sp of all) for (const role of CLASSES) {
    const a = fromAscii(["####", "#@M#", "####"]).allies[0];
    const { fixed = [], learn } = LEARNSETS[sp.id];
    a.species = sp.id;
    a.role = role.id;
    const ordered = [...learn].sort((a, b) => a.level - b.level);
    const initial = [...fixed, ...ordered.slice(0, Math.max(0, CLASS_RULES.freeSkills - fixed.length)).map(c => c.id)];
    for (const level of [ALLY_SKILL_LEVEL, 5, 7, 12]) {
      a.level = level;
      a.skills = initial.map(id => ({ id, cd: 0 }));
      while (a.skills.length < SKILL_RULES.max) {
        const options = skillCandidates(rng, a);
        const native = learn.filter(c => c.level <= level && !a.skills.some(k => k.id === c.id));
        assert.equal(new Set(options).size, 2, sp.id);
        if (native.length === 1) assert.ok(options.includes(native[0].id));
        for (const id of options) {
          assert.ok(!a.skills.some(k => k.id === id));
          if (native.length >= 2) assert.ok(native.some(c => c.id === id));
          if (sp.trait === "shooter") assert.notEqual(skillById(id).kind, "strike");
          if (sp.id in SUPPORT_LEARNSETS) assert.ok(CLASS_RULES.supportKinds.includes(skillById(id).kind));
        }
        a.skills.push({ id: options[0], cd: 0 });
      }
      assert.deepEqual(a.skills.slice(0, fixed.length).map(k => k.id), fixed);
    }
  }
});

test("ぬし専用の仲間は種族の候補が未解禁でも2択。選んで保存し、満員時に補充だけの交換は出ない", () => {
  const s = fromAscii(["####", "#@M#", "####"]);
  const a = s.allies[0];
  const lord = SPECIES.find(sp => sp.lord);
  assert.ok(lord);
  a.species = lord.id;
  a.role = "tank";
  a.level = ALLY_SKILL_LEVEL;
  a.skills = (LEARNSETS[a.species].fixed ?? []).map(id => ({ id, cd: 0 }));
  const rng = { ...createRng(4), chance: () => true };
  allyLearn(s, rng, a, a.level, lord.name);
  const pick = s.allyPick;
  assert.ok(pick?.kind === "skill" && pick.options.every(id => ALLY_SKILLS.tank.some(t => t.id === id)));
  assert.equal(a.skills.length, 3);
  const next = reduce(s, { type: "allyPick", index: 1 });
  assert.equal(next.allies[0].skills[3].id, pick.options[1]);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(next))));
  assert.deepEqual(skillCandidates(rng, next.allies[0]), []);
});

test("新技12種を仲間が使え、敵の習得表には混ざらない", () => {
  const skills = Object.values(ALLY_SKILLS).flat();
  assert.equal(skills.length, 12);
  for (const { id, kind } of skills) {
    assert.ok(Object.values(LEARNSETS).every(set => !set.learn.some(c => c.id === id) && !set.fixed?.includes(id)));
    const row = kind === "ranged" ? "#@M.m.#" : "#@Mm..#";
    const s = fromAscii(["#######", row, "#.m...#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
    if (kind === "ranged") s.monsters.pop();
    const a = s.allies[0];
    a.skills = [{ id, cd: 0 }];
    if (kind === "heal") s.player.hp = 1;
    if (kind === "cure") s.player.ail.poison = 2;
    assert.ok(trySkill(s, createRng(4), a), id);
    assert.ok(a.skills[0].cd > 0);
    if (kind === "heal") assert.ok(s.player.hp > 1);
    if (kind === "cure") assert.equal(s.player.ail.poison, 0);
    if (kind === "buff") assert.ok(a.buff && s.player.buff);
    if (kind === "hex") assert.ok(s.monsters[0].buff);
    if (kind === "area") assert.equal(s.events.filter(e => e.kind === "attack").length, 2);
  }
});
