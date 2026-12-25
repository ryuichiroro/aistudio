// モンスターの攻撃の個性（GD 117 章）。
import { test } from "node:test";
import { isSupportOnly } from "../src/data/waves.js";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyFromOffer } from "../src/core/allies.js";
import { createMonster, monsterStats } from "../src/core/monster.js";
import { chooseSkill, useSkill } from "../src/core/skill-ai.js";
import { initialSkills } from "../src/core/skills.js";
import { BOSS_CHOICES } from "../src/data/bosses.js";
import { SPECIES, speciesById } from "../src/data/monsters.js";
import { LEARNSETS, SKILLS, skillById } from "../src/data/skills.js";
import { TRICK_LEARNERS, TRICK_SKILLS } from "../src/data/skills3.js";
import { skillFacts } from "../src/ui/play-text.js";
import { fromAscii } from "./helpers.js";

/** 横 1 列の部屋。主人公は x=1、敵は foeX。敵のスキルは id だけ @param {string} id @param {number} foeX @param {number[]} [allies] 仲間の x */
function lane(id, foeX, allies = []) {
  const s = fromAscii(["############", "#@.........#", "############"], { rooms: [{ x: 1, y: 1, w: 10, h: 1 }] });
  const foe = createMonster(createRng(1), { id: 50, species: "mokori", level: 5, x: foeX, y: 1 });
  Object.assign(foe, { hp: 500, skills: [{ id, cd: 0 }] });
  s.monsters = [foe];
  s.player.hp = 900;
  s.allies = allies.map((x, i) => ({ ...allyFromOffer(s, { species: "mokori", level: 9, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, x, y: 1, skills: [] }), id: 70 + i, hp: 900 }));
  return { s, foe };
}
/** 当たるまで乱数を変えて使う @param {ReturnType<typeof lane>} scene @param {boolean} [byPlayer] */
function use({ s, foe }, byPlayer = false) {
  for (let seed = 1; seed < 50; seed++) {
    const d = structuredClone(s);
    const user = byPlayer ? d.player : d.monsters[0];
    const targets = byPlayer ? [d.monsters[0]] : chooseSkill(d, d.monsters[0], [d.player, ...d.allies], d.monsters)?.targets ?? [];
    assert.ok(targets.length > 0, "使う相手がいる");
    useSkill(d, createRng(seed), user, { slot: 0, targets }, !byPlayer);
    const hits = d.events.flatMap((e) => (e.kind === "attack" ? [e] : []));
    if (hits.every((e) => e.hit)) return { d, foe: d.monsters.find((m) => m.id === foe.id) ?? d.monsters[0], hits, total: hits.reduce((n, e) => n + e.damage, 0) };
  }
  throw new Error("当たらない");
}

test("20 個あり、どれかの種族が覚える。ふつうの種族はみな 1 つずつ覚え、中ボス・大ボスとサポート向けの種族（GD 157 章）は覚えない", () => {
  assert.equal(TRICK_SKILLS.length, 20);
  assert.equal(new Set(SKILLS.map((s) => s.id)).size, SKILLS.length);
  assert.equal(new Set(SKILLS.map((s) => s.name)).size, SKILLS.length, "名前も重ならない");
  for (const k of TRICK_SKILLS) assert.ok(Object.keys(TRICK_LEARNERS[k.id] ?? {}).length > 0, k.id);
  for (const s of SPECIES) {
    const n = (LEARNSETS[s.id].learn ?? []).filter((c) => TRICK_SKILLS.some((k) => k.id === c.id)).length;
    assert.equal(n, s.boss || s.unique || BOSS_CHOICES.includes(s.id) || LEARNSETS[s.id].fixed || isSupportOnly(s.id) ? 0 : s.id === "hayabusagiri" ? 2 : 1, s.id); // ハヤブサギリは、つつき逃げも覚える（GD 276 章）
  }
  for (const learners of Object.values(TRICK_LEARNERS)) for (const id of Object.keys(learners)) assert.ok(speciesById(id));
  assert.ok(Array.from({ length: 40 }, (_, i) => initialSkills(createRng(i + 1), "kamagiri", 5)).some((l) => l.some((k) => k.id === "twinclaw")));
});

test("連続攻撃は回数ぶん打つ。威力の表示にも回数が出る", () => {
  assert.equal(use(lane("twinclaw", 2)).hits.length, 2);
  assert.equal(use(lane("needleflurry", 2)).hits.length, 3);
  assert.ok(skillFacts("needleflurry", false).lines.some((l) => l.includes("3 回")));
});

test("飛び込みは相手のそばへ移ってから打つ。間の仲間は飛び越える。足止め中は動かない", () => {
  assert.equal(use(lane("divebomb", 5)).foe.x, 2);
  const bound = lane("divebomb", 5);
  bound.foe.ail.bind = 3;
  assert.equal(use(bound).foe.x, 5);
  const blocked = lane("divebomb", 5);
  blocked.s.monsters.push(createMonster(createRng(2), { id: 51, species: "mokori", level: 1, x: 2, y: 1 }));
  assert.equal(use(blocked).foe.x, 3);
});

test("引き寄せ・突き飛ばし・飛びのき", () => {
  const pulled = use(lane("shadowhand", 5)).d;
  assert.deepEqual([pulled.player.x, (pulled.player.ail.bind ?? 0) > 0], [4, true]);
  const scene = lane("gustwing", 2);
  scene.s.player.x = 5;
  assert.equal(use(scene).d.player.x, 7);
  assert.equal(use(lane("peckaway", 2)).foe.x, 4);
});

test("中ボスは引き寄せられない", () => {
  const { s, foe } = lane("vinepull", 4);
  s.player.skills = [{ id: "vinepull", cd: 0 }];
  assert.equal(use({ s, foe }, true).foe.x, 2);
  foe.home = { x: 4, y: 1 };
  assert.equal(use({ s, foe }, true).foe.x, 4);
});

test("並んだ相手すべてに当たる（貫く）。貫かないものは手前だけ", () => {
  const ids = (/** @type {string} */ id) => use(lane(id, 5, [2, 3])).hits.map((h) => h.target);
  assert.deepEqual(ids("bubblestream"), [71, 70, "player"]);
  assert.deepEqual(ids("grudgefire"), [71]);
});

test("とどめ噛みは相手の、恨み火は自分の HP が半分以下で強くなる", () => {
  const bite = (/** @type {number} */ rate) => {
    const scene = lane("finisher", 2);
    scene.foe.hpRate = 50;
    scene.foe.hp = Math.floor(monsterStats(scene.foe).hp * rate);
    scene.s.player.level = 20;
    scene.s.player.skills = [{ id: "finisher", cd: 0 }];
    return use(scene, true).total;
  };
  assert.ok(bite(0.4) > bite(0.9) * 1.5);
  const angry = lane("grudgefire", 4);
  angry.foe.hp = 1;
  assert.ok(use(angry).total > use(lane("grudgefire", 4)).total);
});

test("反動は HP 1 で止まり、弱らせる技は能力を下げる", () => {
  const slam = lane("bodyslam", 2);
  const r = use(slam);
  assert.equal(r.foe.hp, 500 - Math.floor(r.total * (skillById("bodyslam").recoil ?? 0)));
  const last = lane("bodyslam", 2);
  last.foe.hp = 1;
  assert.equal(use(last).foe.hp, 1);
  const claw = use(lane("hexclaw", 2)).d;
  assert.equal(claw.player.buff?.atk, 0.7);
  const acid = use(lane("acidspit", 4)).d;
  assert.equal(acid.player.buff?.def, 0.75);
});
