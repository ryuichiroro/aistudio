// 大ボスの仲間用データ（GD 182 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { BOSS_ALLY_LEARNSETS, BOSS_ALLY_SPECIES, bossAllyId } from "../src/data/boss-allies.js";
import { BOSSES, BOSS_CHOICES, bossInfo, formsOf } from "../src/data/bosses.js";
import { RECOMMENDED_CLASS } from "../src/data/classes.js";
import { lineageById } from "../src/data/lineages.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { STAT_KEYS } from "../src/data/rules.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { allyFromOffer } from "../src/core/allies.js";
import { createMonster, monsterStats } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { computeStats, uniformIvs } from "../src/core/stats.js";
import { cardModel } from "../src/ui/card-model.js";
import { fromAscii } from "./helpers.js";

const FORMS = BOSSES.map((b) => b.species);
/** 仲間にしたときの個体 @param {string} form @param {number} level */
const recruit = (form, level) => allyFromOffer({ nextId: 70 }, { ...createMonster(createRng(5), { id: 1, species: bossAllyId(form), level, x: 2, y: 1 }), shiny: false, ivs: uniformIvs(8) });

test("すべての大ボスの全形態に仲間用データがあり、必須の項目・スキル・絵がそろう", () => {
  assert.deepEqual(BOSS_CHOICES.flatMap((id) => formsOf(id)).sort(), [...FORMS].sort());
  assert.deepEqual(BOSS_ALLY_SPECIES.map((s) => s.id).sort(), FORMS.map(bossAllyId).sort());
  assert.deepEqual(Object.keys(BOSS_ALLY_LEARNSETS).sort(), FORMS.map(bossAllyId).sort());
  for (const form of FORMS) {
    const s = speciesById(bossAllyId(form));
    assert.deepEqual([s.name, s.lineage], [speciesById(form).name, lineageById(s.lineage).id]);
    for (const k of STAT_KEYS) assert.ok(Number.isInteger(s.base[k]) && s.base[k] > 0 && s.growth[k] > 0, `${s.id} ${k}`);
    const { learn } = LEARNSETS[s.id];
    assert.ok(learn.length > 0 && learn[0].level === 1 && learn.every((l) => skillById(l.id) && l.level >= 1), s.id);
    assert.ok(RECOMMENDED_CLASS[s.id], s.id);
    assert.equal(MONSTER_SPRITES[s.id], MONSTER_SPRITES[form]);
  }
});

test("後の形態ほど、Lv1 の能力も成長率も高い（どの能力も前の形態より下がらない）", () => {
  for (const id of BOSS_CHOICES) {
    const line = formsOf(id).map((f) => speciesById(bossAllyId(f)));
    for (let i = 1; i < line.length; i++) for (const part of /** @type {const} */ (["base", "growth"])) {
      const [before, after] = [line[i - 1][part], line[i][part]];
      assert.ok(STAT_KEYS.every((k) => after[k] >= before[k]) && STAT_KEYS.some((k) => after[k] > before[k]), `${line[i].id} ${part}`);
    }
  }
});

test("仲間用の能力にボス補正が入らず、ボスの仕組みや敵の出現にも混ざらない", () => {
  for (const form of FORMS) {
    const s = speciesById(bossAllyId(form));
    assert.deepEqual([s.boss, s.finalHpRate, bossInfo(s.id)], [undefined, undefined, null], s.id);
    assert.ok(!SPECIES.some((x) => x.id === s.id), s.id);
    for (const level of [1, 10]) {
      const ally = recruit(form, level);
      assert.deepEqual([ally.scale, ally.hpRate, ally.power, ally.size], [1, undefined, undefined, undefined], s.id);
      assert.deepEqual(monsterStats(ally), computeStats(s, ally.ivs, level), s.id);
    }
    assert.ok(s.base.hp < speciesById(form).base.hp, s.id);
  }
});

test("今の仕組みのまま仲間として連れて歩け、カードも作れる", () => {
  for (const form of FORMS) {
    let s = fromAscii(["########", "#@....m#", "#......#", "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 2 }] });
    s.allies = [recruit(form, 10)];
    s.nextId = 80;
    for (let i = 0; i < 8; i++) s = reduce(s, { type: "wait" });
    assert.equal(s.allies[0]?.species, bossAllyId(form));
    assert.ok(cardModel(s.allies[0]), form);
  }
});
