// モンスターの追加（4 回目）と悪魔の系統（GD 75 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { BOSS_ALLY_SPECIES } from "../src/data/boss-allies.js";
import { createRng } from "@kit/rng";
import { pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { initialSkills } from "../src/core/skills.js";
import { LINEAGES } from "../src/data/lineages.js";
import { NEW_SPECIES } from "../src/data/monsters3.js";
import { FLOORS } from "../src/data/rules.js";
import { SKILL_ELEMENTS } from "../src/data/skill-fx.js";
import { skillById } from "../src/data/skills.js";
import { NEW_SKILLS } from "../src/data/skills2.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { themesForFloor } from "../src/data/themes/index.js";

test("前からの 8 系統に 3 種ずつ、悪魔に 5 種を足した", () => {
  for (const l of LINEAGES) assert.equal(NEW_SPECIES.filter((s) => s.lineage === l.id).length, l.id === "demon" ? 5 : 3, l.id);
});

test("どの種族も、出てくる階のすべてで住みかの景色に実際に出る。無駄な景色の指定もない", () => {
  for (const s of NEW_SPECIES) {
    const themes = /** @type {readonly string[]} */ (s.themes);
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => themes.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) {
        used.add(t.id);
        const rng = createRng(7);
        assert.ok(Array.from({ length: 800 }, () => pickSpecies(rng, f, t.id)).includes(s.id), `${s.id} ${f}F ${t.id}`);
      }
    }
    assert.equal(used.size, themes.length, s.id);
  }
});

test("悪魔は 1 階から最後の階まで、どの階にも出る景色がある", () => {
  const demons = NEW_SPECIES.filter((s) => s.lineage === "demon").map((s) => s.id);
  for (let f = 1; f <= FLOORS.last; f++) assert.ok(themesForFloor(f, f === FLOORS.last).some((t) => speciesForFloor(f, t.id).some((id) => demons.includes(id))), `${f}F`);
});

test("離れて撃つ種族は、出たときから遠距離スキルを持つ。足したスキルにはどれも属性がある", () => {
  for (const s of NEW_SPECIES.filter((x) => x.trait === "shooter")) {
    for (let seed = 1; seed <= 30; seed++) assert.ok(initialSkills(createRng(seed), s.id, s.floors.max + 1).some((k) => skillById(k.id).kind === "ranged"), `${s.id} ${seed}`);
  }
  for (const k of NEW_SKILLS) assert.ok(SKILL_ELEMENTS[k.id], k.id);
});

test("絵はほかの種族と重ならない（形か色が違う）", () => {
  const ids = Object.keys(MONSTER_SPRITES).filter((id) => !BOSS_ALLY_SPECIES.some((s) => s.id === id)); // 仲間になった大ボスは、ボスと同じ絵
  const seen = new Set(ids.map((id) => MONSTER_SPRITES[id].frames[0].join("")));
  assert.equal(seen.size, ids.length);
});
