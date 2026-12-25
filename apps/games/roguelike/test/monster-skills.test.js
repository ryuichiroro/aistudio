import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { BOSS_ALLY_SPECIES } from "../src/data/boss-allies.js";
import { SPECIES } from "../src/data/monsters.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { initialSkills, rollLearn } from "../src/core/skills.js";
import { trySkill } from "../src/core/skill-ai.js";
import { skillCandidates } from "../src/core/ally-class.js";
import { fromAscii } from "./helpers.js";

/** 仲間になった大ボス（GD 182 章）も同じ検証にかける */
const ALL = [...SPECIES, ...BOSS_ALLY_SPECIES];

test("固定技と習得技に重複がなく、並べ方だけ違う種族や主人公専用の行動がない", () => {
  const sets = new Map();
  for (const { id, trait } of ALL) {
    const { fixed = [], learn } = LEARNSETS[id];
    const ids = [...fixed, ...learn.map(c => c.id)];
    assert.equal(new Set(ids).size, ids.length, id);
    const signature = ids.sort().join("/");
    assert.ok(!sets.has(signature), id + " / " + sets.get(signature));
    sets.set(signature, id);
    const kinds = ids.map(k => skillById(k).kind);
    assert.ok(kinds.every(k => ["heal", "cure", "buff", "hex", "status", "strike", "area", "ranged"].includes(k)), id);
    if (trait === "shooter") {
      assert.ok(kinds.includes("ranged"), id);
      assert.ok(!kinds.includes("strike"), id);
    }
  }
});

test("全種の出現技は枠内。固定技は維持し、各習得候補は解禁 Lv から一度だけ覚えられる", () => {
  for (const { id } of ALL) {
    const { fixed, learn } = LEARNSETS[id];
    const rng = createRng(7);
    const slots = initialSkills(rng, id, 12);
    assert.ok(slots.length > 0 && slots.length <= SKILL_RULES.max, id);
    assert.equal(new Set(slots.map(s => s.id)).size, slots.length, id);
    if (fixed) assert.deepEqual(slots.map(s => s.id), fixed, id);
    const always = { ...rng, chance: () => true };
    for (const candidate of learn) {
      const known = learn.filter(c => c !== candidate).map(c => ({ id: c.id, cd: 0 }));
      assert.equal(rollLearn(always, id, candidate.level - 1, known), null, id);
      assert.equal(rollLearn(always, id, candidate.level, known), candidate.id, id);
      assert.equal(rollLearn(always, id, candidate.level, [...known, { id: candidate.id, cd: 0 }]), null, id);
    }
  }
});

test("全種の固定技と習得候補を戦闘で発動できる", () => {
  for (const { id } of ALL) {
    const { fixed = [], learn } = LEARNSETS[id];
    for (const skill of [...fixed, ...learn.map(c => c.id)]) {
      const kind = skillById(skill).kind;
      const row = kind === "ranged" ? "#.@.m..#" : "#..Mm..#";
      const s = fromAscii(["########", row, kind === "ranged" ? "#......#" : "#...@..#", "########"],
        { rooms: [{ x: 1, y: 1, w: 6, h: 2 }] });
      s.floor = 5;
      const unit = s.monsters[0];
      unit.species = id;
      unit.skills = [{ id: skill, cd: 0 }];
      if (kind === "heal") unit.hp = 1;
      if (kind === "cure") unit.ail.poison = 2;
      if (skillById(skill).stoke) for (const u of [s.player, ...s.allies]) Object.assign(u.ail, { burn: 5, burnStage: 1 }); // 燃えている相手だけに使う（GD 262 章）
      if (skillById(skill).finish) for (const u of [s.player, ...s.allies]) u.hp = 1; // 条件を満たすまで温存する（GD 163 章）
      assert.ok(trySkill(s, createRng(7), unit), id + "/" + skill);
      assert.ok(s.events.some(e => e.kind === "skill" && e.skill === skill), id + "/" + skill);
    }
  }
});

test("モコリは味方の毒を清め水で治す。以前の冒険で覚えたいやしの息も残せる", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  const ally = s.allies[0];
  const rng = createRng(3);
  ally.level = 5;
  ally.skills = ["whirl", "wildcharge", "soothe"].map(id => ({ id, cd: 0 }));
  const choices = skillCandidates(rng, ally);
  assert.ok(choices.includes("clearwater"));
  assert.equal(new Set(choices).size, 2);
  ally.skills.push({ id: "clearwater", cd: 0 });
  s.player.ail.poison = 2;
  assert.ok(trySkill(s, rng, ally));
  assert.equal(s.player.ail.poison, 0);
  assert.equal(ally.skills[2].id, "soothe");
  assert.ok(ally.skills[3].cd > 0);
});

test("ゲッコウコは主力技の冷却中にも敵・仲間のどちらでもきらめき撃ちを使える", () => {
  for (const enemy of [false, true]) {
    const s = fromAscii(["#######", "#@M..m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    const unit = enemy ? s.monsters[0] : s.allies[0];
    unit.species = "gekkouko";
    unit.skills = LEARNSETS[unit.species].learn.map(({ id }) => ({ id, cd: id === "glintshot" ? 0 : 1 }));
    assert.ok(trySkill(s, createRng(7), unit));
    assert.ok(s.events.some(e => e.kind === "skill" && e.skill === "glintshot"));
  }
});
