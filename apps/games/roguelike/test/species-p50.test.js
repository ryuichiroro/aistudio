// モンスターの追加（3 回目）と機械の系統（GD 50 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { initialSkills } from "../src/core/skills.js";
import { MORE_SPECIES } from "../src/data/monsters2.js";
import { skillById } from "../src/data/skills.js";
import { FLOORS } from "../src/data/rules.js";
import { themesForFloor } from "../src/data/themes/index.js";

test("足したのは 15 種で、うち機械が 5 種", () => {
  assert.equal(MORE_SPECIES.length, 15);
  assert.equal(MORE_SPECIES.filter((s) => s.lineage === "machine").length, 5);
});

test("どの種族も、出てくる階のすべてで、住みかの景色のどれかに実際に出る。無駄な景色の指定もない", () => {
  for (const s of MORE_SPECIES) {
    const themes = /** @type {readonly string[]} */ (s.themes);
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => themes.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) {
        used.add(t.id);
        const rng = createRng(7);
        assert.ok(Array.from({ length: 500 }, () => pickSpecies(rng, f, t.id)).includes(s.id), `${s.id} ${f}F ${t.id}`);
      }
    }
    assert.equal(used.size, themes.length, s.id);
  }
});

test("機械は 1 階から最後の階まで、どの階にも出る景色がある", () => {
  const machines = MORE_SPECIES.filter((s) => s.lineage === "machine").map((s) => s.id);
  for (let f = 1; f <= FLOORS.last; f++) {
    assert.ok(themesForFloor(f, f === FLOORS.last).some((t) => speciesForFloor(f, t.id).some((id) => machines.includes(id))), `${f}F`);
  }
});

test("離れて撃つ種族は、出たときから遠距離スキルを持つ", () => {
  for (const s of MORE_SPECIES.filter((x) => x.trait === "shooter")) {
    for (let seed = 1; seed <= 30; seed++) {
      const skills = initialSkills(createRng(seed), s.id, s.floors.max + 1);
      assert.ok(skills.some((k) => skillById(k.id).kind === "ranged"), `${s.id} ${seed}`);
    }
  }
});
