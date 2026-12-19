// 仲間になった大ボスの固有特性と固有スキル（GD 183 章）
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { BOSS_ALLY_SKILLS, BOSS_ALLY_SPECIES, bossAllyId } from "../src/data/boss-allies.js";
import { BOSSES, BOSS_CHOICES, formsOf } from "../src/data/bosses.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { TALENTS } from "../src/data/talents.js";
import { allyAttack, damageEnemy, enemyAttack } from "../src/core/actions.js";
import { bossGuardRate, cocoonHeal, feastOnKill } from "../src/core/boss-talents.js";
import { copyState } from "../src/core/copy.js";
import { evadeChance } from "../src/core/gear-effects.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { fuseSkills } from "../src/core/fuse.js";
import { initialSkills, rollLearn } from "../src/core/skills.js";
import { trySkill } from "../src/core/skill-ai.js";
import { cardModel } from "../src/ui/card-model.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }], level: 10 };
/** 主人公 @・仲間 M（大ボスの form）・敵 m の場面 @param {string} form @param {string[]} [rows] */
function scene(form, rows = ["#########", "#.......#", "#.@Mm...#", "#.......#", "#########"]) {
  const s = fromAscii(rows, ROOM);
  const [a] = s.allies;
  Object.assign(a, { species: bossAllyId(form), skills: [] });
  a.hp = allyPower(a).hp;
  for (const m of s.monsters) m.skills = [];
  return s;
}
/** @param {string} form */
const amount = (form) => TALENTS[/** @type {import("../src/data/talents.js").TalentId} */ (speciesById(bossAllyId(form)).talent)].amount;

test("どの大ボスも固有の特性を 1 種類持ち、形態が進むと強くなる。ほかの種族は持たない", () => {
  const kinds = BOSS_CHOICES.map((id) => {
    const line = formsOf(id).map((f) => TALENTS[/** @type {import("../src/data/talents.js").TalentId} */ (speciesById(bossAllyId(f)).talent)]);
    assert.equal(new Set(line.map((t) => t.kind)).size, 1, id);
    for (let i = 1; i < line.length; i++) assert.ok(line[i].amount > line[i - 1].amount, id);
    return line[0].kind;
  });
  assert.ok(kinds.every(Boolean) && new Set(kinds).size === BOSS_CHOICES.length);
  assert.ok(SPECIES.every((s) => !s.talent || !TALENTS[s.talent].kind));
});

test("固有スキルは形態ごとに 1 つで、最初から持つ。だれの習得候補にも入らず（合成で渡らない）、残りの枠は Lv で埋まる", () => {
  const own = BOSS_ALLY_SPECIES.map((s) => LEARNSETS[s.id].fixed ?? []);
  assert.deepEqual(own.flat().sort(), BOSS_ALLY_SKILLS.map((k) => k.id).sort());
  for (const s of BOSS_ALLY_SPECIES) {
    const { fixed = [], learn } = LEARNSETS[s.id];
    assert.deepEqual(initialSkills(createRng(1), s.id, 1).map((k) => k.id), fixed);
    assert.equal(fixed.length + learn.length, SKILL_RULES.max, s.id);
    assert.deepEqual(learn.map((c) => c.level), [2, 5, 8], s.id);
    const always = { ...createRng(1), chance: () => true };
    const known = fixed.map((id) => ({ id, cd: 0 }));
    for (const { id, level } of learn) { // 決めた Lv で 1 つずつ覚える
      assert.equal(rollLearn(always, s.id, level - 1, known), null, s.id);
      assert.equal(rollLearn(always, s.id, level, known), id, s.id);
      known.push({ id, cd: 0 });
    }
  }
  for (const set of Object.values(LEARNSETS)) assert.ok(set.learn.every((c) => !BOSS_ALLY_SKILLS.some((k) => k.id === c.id)));
});

test("固有スキルは合成で受け継げず、同じものを重ねることもできない。ふつうのスキルは受け継げる", () => {
  const s = scene("ooguro");
  const base = { ...s.allies[0], skills: [{ id: "bossCharge", cd: 0 }] };
  const plain = { ...structuredClone(s.allies[0]), id: 91, species: "mokori", skills: [] };
  for (const k of BOSS_ALLY_SKILLS) {
    const mate = { ...structuredClone(base), id: 90, skills: [{ id: k.id, cd: 0 }, { id: "rockbreak", cd: 0 }] };
    for (const to of [base, plain]) assert.deepEqual(fuseSkills(to, mate), [{ id: "rockbreak", up: false }], k.id);
  }
});

test("特性を持たない仲間には、どの効き目も出ない", () => {
  const s = scene("ooguro");
  const [a] = s.allies;
  a.species = "mokori";
  a.hp = s.player.hp = 5;
  a.skills = [{ id: "whirl", cd: 4 }];
  const before = structuredClone(s);
  assert.equal(bossGuardRate(s, s.monsters[0], a), 1);
  assert.equal(evadeChance({ ...s }, { ...a, ail: { ...a.ail, sleep: 1 } }, s.monsters[0]), 0);
  cocoonHeal(s);
  feastOnKill(s, a);
  feastOnKill(s, s.player);
  assert.deepEqual(s, before);
});

test("敵として戦う大ボスは、固有特性も固有スキルも持たない", () => {
  for (const { species } of BOSSES) {
    assert.equal(speciesById(species).talent, undefined, species);
    assert.ok(!(LEARNSETS[species].fixed ?? []).some((id) => BOSS_ALLY_SKILLS.some((k) => k.id === id)), species);
  }
});

test("固有スキルを戦闘で使い、打つ技は敵の HP を減らす", () => {
  const far = ["#########", "#.......#", "#@M..m..#", "#.......#", "#########"];
  const pair = ["#########", "#...m...#", "#.@Mm...#", "#.......#", "#########"];
  for (const s of BOSS_ALLY_SPECIES) {
    const id = (LEARNSETS[s.id].fixed ?? [])[0];
    const { kind } = skillById(id);
    let hit = false;
    for (let seed = 1; seed <= 20 && !hit; seed++) {
      const d = scene(s.id.replace(/Ally$/, ""), kind === "ranged" ? far : pair);
      d.allies[0].skills = [{ id, cd: 0 }];
      for (const m of d.monsters) m.hp = 500;
      assert.ok(trySkill(d, createRng(seed), d.allies[0]), id);
      hit = kind === "buff" ? d.allies[0].buff !== null : d.monsters.some((m) => m.hp < 500);
    }
    assert.ok(hit, id);
  }
});

test("王の甲殻は本人の、深海の重圧は隣の敵から味方全員の、受けるダメージを減らす（重圧は重ならない）", () => {
  for (const form of ["ooguro", "ooguro2"]) {
    const s = scene(form);
    assert.equal(bossGuardRate(s, s.monsters[0], s.allies[0]), 1 - amount(form));
    assert.equal(bossGuardRate(s, s.monsters[0], s.player), 1);
  }
  for (const form of ["mergoa", "mergoa2"]) {
    const s = scene(form);
    s.allies.push({ ...structuredClone(s.allies[0]), id: 90, y: 3 });
    assert.equal(bossGuardRate(s, s.monsters[0], s.player), 1 - amount(form));
    s.monsters[0].x += 2;
    assert.equal(bossGuardRate(s, s.monsters[0], s.player), 1, "離れれば効かない");
  }
  const total = (/** @type {string} */ form) => {
    let sum = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const d = scene("ooguro");
      d.allies[0].species = form;
      d.allies[0].hp = 9999;
      d.monsters[0].level = 40;
      d.monsters[0].species = "ooguro2Ally"; // 防御との差が出るよう、攻撃の高い敵
      enemyAttack(d, createRng(seed), d.monsters[0], d.allies[0]);
      sum += 9999 - d.allies[0].hp;
    }
    return sum;
  };
  assert.ok(total("ooguro2Ally") > 0 && total("ooguro2Ally") < total("ooguroAlly"), "実際の攻撃でも減る");
});

test("風読みは回避率に足され、眠っている間は効かない", () => {
  for (const form of ["nagihara", "nagihara2"]) {
    const s = scene(form);
    const [a] = s.allies;
    const on = evadeChance(s, a, s.monsters[0]);
    a.ail.sleep = 2;
    assert.ok(on >= amount(form), form);
    assert.equal(evadeChance(s, a, s.monsters[0]), 0);
  }
});

test("繭の加護は、起きている敵が見えている間だけ、自分と隣の味方を回復する（最大 HP まで。空腹の主人公は除く）", () => {
  for (const form of ["mayunonushi", "mayunonushi2", "mayuqueen"]) {
    const s = scene(form);
    const max = playerPower(s).hp;
    s.player.hp = s.allies[0].hp = 5;
    const d = copyState(s);
    cocoonHeal(d);
    assert.equal(d.player.hp, 5 + Math.max(1, Math.floor(max * amount(form))), form);
    assert.equal(d.allies[0].hp, 5 + Math.floor(allyPower(s.allies[0]).hp * amount(form)), form);
    for (const change of [(/** @type {typeof s} */ x) => { x.monsters = []; }, (/** @type {typeof s} */ x) => { x.monsters[0].dormant = true; }]) {
      const quiet = copyState(s);
      change(quiet);
      cocoonHeal(quiet);
      assert.equal(quiet.player.hp, 5);
    }
    const hungry = copyState(s);
    hungry.player.satiety = 0;
    hungry.allies[0].hp = allyPower(hungry.allies[0]).hp;
    cocoonHeal(hungry);
    assert.deepEqual([hungry.player.hp, hungry.allies[0].hp], [5, allyPower(hungry.allies[0]).hp]);
  }
});

test("灯喰らいは、倒した本人だけ HP を回復し、クールタイムを 2 縮める", () => {
  for (const form of ["sumikui", "sumikui2"]) {
    const s = scene(form);
    const [a] = s.allies;
    a.hp = 5;
    a.skills = [{ id: "venom", cd: 5 }, { id: "soulbite", cd: 1 }];
    const byHero = copyState(s);
    damageEnemy(byHero, createRng(1), byHero.monsters[0], 9999, byHero.player);
    assert.deepEqual([byHero.allies[0].hp, byHero.allies[0].skills.map((k) => k.cd)], [5, [5, 1]]);
    damageEnemy(s, createRng(1), s.monsters[0], 9999, a);
    assert.ok(a.hp >= 5 + Math.floor(allyPower({ ...a, level: 10 }).hp * amount(form)), form);
    assert.deepEqual(a.skills.map((k) => k.cd), [3, 0]);
  }
});

test("カードに特性と固有スキルが出て、通常の攻撃もできる", () => {
  const s = scene("sumikui2");
  s.allies[0].skills = [{ id: "bossDevour", cd: 0 }];
  const names = cardModel(s.allies[0]).skills.map((k) => k.name);
  assert.ok(names[0].includes("灯喰らい") && names.some((n) => n.includes("夜喰らい")));
  allyAttack(s, createRng(1), s.allies[0], 0);
  assert.equal(s.status, "playing");
});
