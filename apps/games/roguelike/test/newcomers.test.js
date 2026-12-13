// 出る種類の少ない景色に足した種族と、同じ敵の出にくさ（GD 146 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { addMonster, enterFloor } from "../src/core/floor.js";
import { pickSpecies, speciesForFloor } from "../src/core/monster.js";
import { createGame } from "../src/core/reduce.js";
import { initialSkills } from "../src/core/skills.js";
import { NEWCOMER_SPECIES } from "../src/data/newcomers.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { SKILL_ELEMENTS } from "../src/data/skill-fx.js";
import { THEMES, themesForFloor } from "../src/data/themes/index.js";
import { speciesById } from "../src/data/monsters.js";

test("8 種とも、出る階のすべてで住みかの景色に出る。撃つ種族は初めから遠距離スキルを持つ", () => {
  assert.equal(NEWCOMER_SPECIES.length, 8);
  for (const s of NEWCOMER_SPECIES) {
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => s.themes?.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) { used.add(t.id); assert.ok(speciesForFloor(f, t.id).includes(s.id)); }
    }
    assert.equal(used.size, s.themes?.length, s.id);
    if (s.trait === "shooter") for (let seed = 1; seed <= 30; seed++) assert.ok(initialSkills(createRng(seed), s.id, s.floors.max + 1).some((k) => skillById(k.id).kind === "ranged"), s.id);
    assert.ok(SKILL_ELEMENTS[`n${s.id[0].toUpperCase()}${s.id.slice(1)}`], s.id);
  }
});

test("どの景色・階でも、その景色の敵が 9 種以上いる", () => {
  for (let f = 1; f <= FLOORS.last; f++) for (const t of themesForFloor(f, f === FLOORS.last)) {
    const n = speciesForFloor(f, t.id).filter((id) => speciesById(id).themes).length;
    assert.ok(n >= 9, `${t.id} ${f}F: ${n}`);
  }
  assert.equal(THEMES.length, 10);
});

test("もう出た種族は出にくいが、出なくはならない", () => {
  const count = (/** @type {Record<string, number>} */ spawned) => {
    const rng = createRng(3);
    return Array.from({ length: 4000 }, () => pickSpecies(rng, 1, "mossCave", spawned)).filter((id) => id === "koroishi").length;
  };
  const [none, two] = [count({}), count({ koroishi: 2 })];
  assert.ok(two > 0 && two < none * 0.4, `${none} → ${two}`);
});

test("出た数を階ごとに数え、次の階へは減らして持ち越す。入力の数は書き換えない", () => {
  const s = createGame(5);
  const total = (/** @type {Record<string, number> | undefined} */ c) => Object.values(c ?? {}).reduce((a, n) => a + n, 0);
  const before = s.spawned;
  const n = total(before);
  assert.ok(n >= 11);
  addMonster(s, createRng(1), 1);
  assert.deepEqual([total(before), total(s.spawned)], [n, n + 1]);
  s.floor = 2;
  enterFloor(s, createRng(2));
  assert.ok(total(s.spawned) >= (n + 1) / 2 + 11);
});

test("1 つの階で同じ種族ばかりにならない（最初の 11 体前後のうち、いちばん多い種族は平均 3 体以下）", () => {
  let top = 0;
  for (let seed = 1; seed <= 60; seed++) {
    /** @type {Record<string, number>} */
    const c = {};
    for (const m of createGame(seed).monsters) if (!speciesById(m.species).unique) c[m.species] = (c[m.species] ?? 0) + 1;
    top += Math.max(...Object.values(c));
  }
  assert.ok(top / 60 <= 3, `${top / 60}`);
});
