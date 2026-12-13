import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createMonster } from "../src/core/monster.js";
import { initialSkills, rollLearn, tickStatus } from "../src/core/skills.js";
import { chooseSkill, inLine, useSkill } from "../src/core/skill-ai.js";
import { allyGainExp, expForNext } from "../src/core/progress.js";
import { unitPower } from "../src/core/effective.js";
import { LEARNSETS, SKILLS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { SPECIES } from "../src/data/monsters.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @param {string[]} ids */
const slots = (ids) => ids.map((id) => ({ id, cd: 0 }));

test("data: すべての種族に習得候補があり、候補はどれも実在するスキル。数値がそろっている", () => {
  for (const s of SPECIES) assert.ok(LEARNSETS[s.id], s.id);
  for (const set of Object.values(LEARNSETS)) for (const id of [...set.learn.map((c) => c.id), ...(set.fixed ?? [])]) assert.ok(skillById(id));
  for (const k of SKILLS) {
    assert.ok(k.cooldown > 0 && k.name && k.desc);
    if (k.kind === "status") assert.ok(k.ail && (k.turns ?? 0) > 0);
    if (k.kind === "ranged") assert.ok((k.range ?? 0) >= 2);
  }
});

test("習得の再現性: 同じシードなら同じスキル、出現 Lv までの候補だけ（足りなければいちばん低い候補）、最大 4 つ", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const a = initialSkills(createRng(seed), "tsuchikure", 12);
    assert.deepEqual(a, initialSkills(createRng(seed), "tsuchikure", 12));
    assert.ok(a.length <= SKILL_RULES.max);
    const low = initialSkills(createRng(seed), "tsuchikure", 4);
    const lowest = Math.min(...LEARNSETS.tsuchikure.learn.map((c) => c.level));
    for (const s of low) assert.ok(LEARNSETS.tsuchikure.learn.some((c) => c.id === s.id && c.level <= Math.max(4, lowest)), s.id);
  }
  const g1 = createGame(9, { startFloor: 4 });
  assert.deepEqual(g1.monsters.map((m) => m.skills), createGame(9, { startFloor: 4 }).monsters.map((m) => m.skills));
  assert.ok(createGame(9, { startFloor: 4 }).monsters.some((m) => m.skills.length > 0), "深い階の敵はスキルを持って出る");
  for (let seed = 1; seed <= 20; seed++) {
    const m = createMonster(createRng(seed), { id: 1, species: "mokori", level: 1, x: 0, y: 0 });
    assert.equal(m.skills.length, 1, "Lv1 でも最低 1 つ（GD 21.2）");
    const lowest = Math.min(...LEARNSETS.mokori.learn.map((c) => c.level));
    assert.ok(LEARNSETS.mokori.learn.some((c) => c.id === m.skills[0].id && c.level === lowest), "覚えられる Lv がいちばん低い候補から");
  }
});

test("習得の確率: 同じ Lv では候補のどれか、覚えているものは選ばれない", () => {
  let learned = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const id = rollLearn(createRng(seed), "mokori", 9, slots(["whirl"]));
    if (!id) continue;
    learned += 1;
    assert.ok(LEARNSETS.mokori.learn.some((c) => c.id === id) && id !== "whirl");
  }
  assert.ok(Math.abs(learned / 400 - SKILL_RULES.learnChance) < 0.08, `${learned}`);
});

test("仲間のレベルアップで覚える。4 つ埋まっていれば忘れるものを選ぶ（選ぶまでほかの行動はできず、ターンは使わない）", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  s.allies[0] = { ...s.allies[0], species: "mokori", level: 7, skills: slots(["rockbreak", "needle", "shell", "venom"]) };
  let found = /** @type {GameState | null} */ (null);
  for (let seed = 1; seed <= 200 && !found; seed++) {
    const d = structuredClone(s);
    allyGainExp(d, createRng(seed), d.allies[0], expForNext(7) - d.allies[0].exp);
    if (d.skillOffer) found = d;
  }
  assert.ok(found, "4 つ埋まっていれば返事待ちになる");
  const offer = /** @type {import("../src/core/skills.js").SkillOffer} */ (found.skillOffer);
  assert.equal(reduce(found, { type: "wait" }), found, "選ぶまでほかの行動はできない");
  const replaced = reduce(found, { type: "learn", forget: 1 });
  assert.equal(replaced.allies[0].skills[1].id, offer.skill);
  assert.equal(replaced.turn, found.turn);
  assert.equal(replaced.skillOffer, null);
  const kept = reduce(found, { type: "learn", forget: null });
  assert.deepEqual(kept.allies[0].skills.map((k) => k.id), ["rockbreak", "needle", "shell", "venom"], "覚えない");
});

test("クールタイム: 使うと cooldown ターン使えず、1 ターンごとに 1 減る", () => {
  const s = fromAscii(["#####", "#@Mm#", "#####"], { level: 8 });
  s.allies[0].skills = slots(["rockbreak"]);
  s.monsters[0] = { ...s.monsters[0], hp: 999 };
  s.player = { ...s.player, hp: 999 };
  const used = reduce(s, { type: "wait" });
  assert.ok(used.events.some((e) => e.kind === "skill" && e.skill === "rockbreak"));
  const cd = skillById("rockbreak").cooldown;
  assert.equal(used.allies[0].skills[0].cd, cd - 1, "使ったターンの終わりに 1 減る");
  let t = used;
  for (let i = 1; i < cd; i++) {
    t = { ...reduce(t, { type: "wait" }), player: { ...t.player, hp: 999 } };
    assert.ok(!t.events.some((e) => e.kind === "skill"), `${i} ターン後はまだ使えない`);
  }
  t = reduce(t, { type: "wait" });
  assert.ok(t.events.some((e) => e.kind === "skill"), "クールタイムが明けたらまた使う");
});

test("状態異常: 毒は毎ターン減り HP 1 で止まる、足止めは動けない、眠りは攻撃を受けると覚める。どれも時間で解ける", () => {
  const s = fromAscii(["#######", "#@...m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  const m = s.monsters[0];
  m.hp = 3;
  m.ail = { sleep: 0, poison: 4, bind: 0 };
  for (let i = 0; i < 4; i++) tickStatus(s, (u) => unitPower(s, u).hp);
  assert.equal(m.hp, 1, "HP 1 で止まる");
  assert.equal(m.ail.poison, 0, "解ける");

  const b = fromAscii(["#######", "#@...m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  b.monsters[0].ail = { sleep: 0, poison: 0, bind: 2 };
  const b1 = reduce(b, { type: "wait" });
  assert.equal(b1.monsters[0].x, 5, "足止め中は動けない");
  const b2 = reduce(b1, { type: "wait" });
  const b3 = reduce(b2, { type: "wait" });
  assert.equal(b2.monsters[0].ail.bind, 0);
  assert.ok(b3.monsters[0].x < 5, "解けたら動く");

  const z = fromAscii(["#####", "#@m.#", "#####"]);
  z.monsters[0] = { ...z.monsters[0], hp: 999, ail: { sleep: 3, poison: 0, bind: 0 } };
  const z1 = reduce(z, { type: "wait" });
  assert.equal(z1.monsters[0].ail.sleep, 2, "眠っている間は手番で減る");
  assert.ok(!z1.events.some((e) => e.kind === "attack" && e.attacker === z.monsters[0].id));
  let hit = z1;
  for (let seed = 1; seed < 50 && hit.monsters[0].ail.sleep > 0; seed++) hit = reduce({ ...z1, rngState: seed }, { type: "move", dir: "e" });
  assert.equal(hit.monsters[0].ail.sleep, 0, "攻撃を受けると覚める");

  const p = fromAscii(["#####", "#@..#", "#####"]);
  p.player = { ...p.player, ail: { sleep: 2, poison: 0, bind: 0 } };
  const p1 = reduce(p, { type: "move", dir: "e" });
  assert.equal(p1.player.x, 1, "眠っているプレイヤーは動けない");
  assert.equal(p1.turn, 1, "ターンは過ぎる");
  const q = fromAscii(["#####", "#@..#", "#####"]);
  q.player = { ...q.player, ail: { sleep: 0, poison: 0, bind: 1 } };
  assert.equal(reduce(q, { type: "move", dir: "e" }).player.x, 1, "足止めのプレイヤーは動けない");
});

test("AI の使い分け: HP が減ったら回復、隣に 2 体なら範囲、前が詰まっていたら遠距離、隣なら強い一撃", () => {
  const s = fromAscii(["#########", "#..m....#", "#..@MU..#", "#..m....#", "#########"], { level: 9, rooms: [{ x: 1, y: 1, w: 7, h: 3 }] });
  const [m1, m2] = s.monsters;
  const ally = s.allies[0];
  ally.skills = slots(["soothe", "whirl", "rockbreak", "needle"]);
  const friends = [s.player, ...s.allies];
  /** @param {import("../src/core/monster.js").Ally} u */
  const pick = (u) => { const c = chooseSkill(s, u, s.monsters, friends); return c && u.skills[c.slot].id; };
  s.player.hp = 1;
  assert.equal(pick(ally), "soothe", "HP が減った味方がいれば回復");
  s.player.hp = unitPower(s, s.player).hp;
  m1.x = 5; m1.y = 1; m2.x = 5; m2.y = 3;
  assert.equal(pick(ally), "whirl", "隣に 2 体");
  m2.x = 7; m2.y = 3;
  assert.equal(pick(ally), "rockbreak", "隣に 1 体");
  const back = s.allies[1];
  back.skills = slots(["needle", "rockbreak"]);
  m1.x = 3; m1.y = 2;
  s.player.x = 4; s.player.y = 3;
  ally.x = 4; ally.y = 2;
  back.x = 5; back.y = 2;
  assert.ok(inLine(s, back, m1, 3, s.monsters), "味方越しに一直線");
  assert.equal(pick(back), "needle", "前が詰まっていたら遠距離");
  back.skills[0].cd = 2;
  assert.equal(pick(back), null, "クールタイム中は使わない");
});

test("仲間ごとにスキルを使う / 使わないを切り替えられる（ターンを使わない）。使わないなら使わない", () => {
  const s = fromAscii(["#####", "#@Mm#", "#####"], { level: 8 });
  s.allies[0].skills = slots(["rockbreak"]);
  s.monsters[0] = { ...s.monsters[0], hp: 999 };
  const off = reduce(s, { type: "skillToggle", id: s.allies[0].id });
  assert.equal(off.allies[0].useSkills, false);
  assert.equal(off.turn, s.turn);
  assert.ok(!reduce(off, { type: "wait" }).events.some((e) => e.kind === "skill"));
});

test("仲間にするとスキルを引き継ぐ", () => {
  const s = fromAscii(["####", "#@.#", "####"]);
  const offer = { species: "tsunousa", level: 5, ivs: { hp: 1, atk: 1, def: 1, spd: 1, luk: 1 }, shiny: false, x: 2, y: 1, skills: slots(["needle"]) };
  const after = reduce({ ...s, offer }, { type: "recruit", accept: true });
  assert.deepEqual(after.allies[0].skills, slots(["needle"]));
  assert.equal(after.allies[0].useSkills, true);
});

test("1 階の敵は防御の上がるスキルを使わない。2 階からは使い、仲間と攻撃だけのものは 1 階でも使う（GD 103 章）", () => {
  const used = (/** @type {number} */ floor, /** @type {string} */ id, /** @type {boolean} */ ally = false) => {
    const s = fromAscii(["#######", "#@M.m.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    s.floor = floor;
    const unit = ally ? s.allies[0] : s.monsters[0];
    unit.skills = slots([id]);
    const party = [s.player, ...s.allies];
    return chooseSkill(s, unit, ally ? s.monsters : party, ally ? party : s.monsters) !== null;
  };
  for (const id of ["shell", "silverward", "nightdance"]) {
    assert.equal(used(1, id), false, id);
    assert.equal(used(2, id), true, id);
  }
  assert.equal(used(1, "rally"), true, "攻撃だけなら使う");
  assert.equal(used(1, "shell", true), true, "仲間は使う");
});

test("敵の防御アップだけ、続くターンが 1 短く、クールタイムが 1 長い（GD 104 章）", () => {
  const use = (/** @type {string} */ id, /** @type {boolean} */ enemy) => {
    const s = fromAscii(["#######", "#@M.m.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    const unit = enemy ? s.monsters[0] : s.allies[0];
    unit.skills = slots([id]);
    useSkill(s, createRng(1), unit, { slot: 0, targets: [unit] }, enemy);
    return [unit.buff?.turns, unit.skills[0].cd];
  };
  for (const id of ["shell", "silverward", "nightdance"]) {
    const { turns = 0, cooldown } = skillById(id);
    assert.deepEqual(use(id, true), [turns - 1, cooldown + 1], id);
    assert.deepEqual(use(id, false), [turns, cooldown], `${id} 仲間`);
  }
  const rally = skillById("rally");
  assert.deepEqual(use("rally", true), [rally.turns, rally.cooldown], "攻撃だけのものは変わらない");
});

test("毒の 1 ターンの減りは、ふつうの敵 10%・主人公と仲間 8%・中ボス 6%。最低 2（GD 118 章）", () => {
  const loss = (/** @type {"foe" | "party" | "strong"} */ who, /** @type {number} */ max) => {
    const s = fromAscii(["#######", "#@...m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
    const u = who === "party" ? s.player : s.monsters[0];
    if (who === "strong") s.monsters[0].home = { x: 5, y: 1 };
    u.hp = max;
    u.ail = { sleep: 0, poison: 3, bind: 0 };
    tickStatus(s, () => max);
    return max - u.hp;
  };
  assert.deepEqual([loss("foe", 200), loss("party", 200), loss("strong", 200)], [20, 16, 12]);
  assert.deepEqual([loss("foe", 12), loss("party", 12)], [2, 2]);
});
