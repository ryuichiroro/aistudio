// 新顔 40 種（GD 173〜175 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { speciesForFloor } from "../src/core/monster.js";
import { initialSkills } from "../src/core/skills.js";
import { DEX_DESC } from "../src/data/dex.js";
import { SPECIES } from "../src/data/monsters.js";
import { NEWCOMER3_SPECIES } from "../src/data/newcomers3.js";
import { NEWCOMER4_SPECIES } from "../src/data/newcomers4.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { themesForFloor } from "../src/data/themes/index.js";

const NEWCOMERS = [...NEWCOMER3_SPECIES, ...NEWCOMER4_SPECIES];

test("40 種とも、出る階のすべてで住みかの景色に出る。どの階にも新顔がいて、無駄な景色の指定はない", () => {
  assert.equal(NEWCOMERS.length, 40);
  const floors = new Set();
  for (const s of NEWCOMERS) {
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => s.themes?.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) { used.add(t.id); floors.add(f); assert.ok(speciesForFloor(f, t.id).includes(s.id)); }
    }
    assert.equal(used.size, s.themes?.length, s.id);
  }
  assert.equal(floors.size, FLOORS.last);
});

test("名前は重ならず、図鑑の文があり、絵の 2 コマと色違いは別の絵になる。撃つ種族は初めから遠距離スキルを持つ", () => {
  assert.equal(new Set(SPECIES.map((s) => s.name)).size, SPECIES.length);
  for (const s of NEWCOMERS) {
    assert.ok(DEX_DESC[s.id]?.endsWith("。"), s.id);
    const { frames, palette, shinyPalette } = MONSTER_SPRITES[s.id];
    assert.notDeepEqual(frames[0], frames[1], s.id);
    assert.notDeepEqual(palette, shinyPalette, s.id);
    if (s.trait === "shooter") for (let seed = 1; seed <= 30; seed++) assert.ok(initialSkills(createRng(seed), s.id, s.floors.max + 1).some((k) => skillById(k.id).kind === "ranged"), s.id);
  }
});

test("形の変わった 10 種は、左右対称でない", () => {
  for (const s of NEWCOMER4_SPECIES) assert.ok(MONSTER_SPRITES[s.id].frames[0].some((r) => r !== [...r].reverse().join("")), s.id);
});
