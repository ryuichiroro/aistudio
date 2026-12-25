// 敵の HP の倍率と、加わる仲間の Lv（GD 52 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyFromOffer, recruitLevel, rollRecruit } from "../src/core/allies.js";
import { createBoss, createMidBoss, createMonster, enemyHpRate, foePower, monsterStats } from "../src/core/monster.js";
import { makeNushi } from "../src/core/nushi.js";
import { BOSS_CHOICES, bossInfo, formsOf } from "../src/data/bosses.js";
import { UNIQUE_MIDBOSSES, uniqueMidBoss } from "../src/data/midbosses.js";
import { BOSS, ENEMY_HP_RATE, MIDBOSS } from "../src/data/rules.js";
import { SKILL_RULES } from "../src/data/skills.js";
import { createGame } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const at = { id: 1, x: 2, y: 1 };

test("雑魚・ぬしの HP は 1.2 倍、中ボスはさらに中ボスごとの倍率、大ボスはさらにボスごとの倍率 × 最後の階の 2.4 倍。ほかの能力は変わらない", () => {
  assert.equal(ENEMY_HP_RATE, 1.2);
  const nushi = createMonster(createRng(2), { ...at, species: "mokori", level: 3 });
  makeNushi(nushi, 0);
  const own = UNIQUE_MIDBOSSES[0];
  const foes = [
    createMonster(createRng(1), { ...at, species: "mokori", level: 3, scale: 1.38 }), nushi,
    createMidBoss(createRng(1), { ...at, species: UNIQUE_MIDBOSSES[0].species, floor: 2 }),
    ...BOSS_CHOICES.map((species) => createBoss({ ...at, species })),
  ];
  for (const m of foes) {
    const plain = monsterStats({ ...m, hpRate: undefined });
    const now = monsterStats(m);
    const final = m.species === "nagihara" ? 2 : 1;
    assert.equal(now.hp, final * Math.round(plain.hp / final * ENEMY_HP_RATE * (BOSS_CHOICES.includes(m.species) ? 2.4 * (bossInfo(m.species)?.hpRate ?? BOSS.hpRate) : m.home ? own.hpRate ?? MIDBOSS.hpRate : 1)), m.species);
    assert.equal(m.hp, now.hp, "満タンで現れる");
    assert.deepEqual({ ...now, hp: 0 }, { ...plain, hp: 0 });
  }
});

test("ヴィンナギの両形態は、端数処理後の最大 HP と初期 HP が 2 倍", () => {
  for (const species of ["nagihara", "nagihara2"]) {
    const m = createBoss({ ...at, species });
    const half = Math.round(Math.floor(96 * (m.power ?? 1)) * (m.hpRate ?? 1));
    assert.deepEqual([m.hp, monsterStats(m).hp], [half * 2, half * 2]);
  }
});

test("大ボスの強さはボスごとの倍率（GD 166 章）: 最初の姿に書き、進化しても続く", () => {
  for (const species of BOSS_CHOICES) {
    const info = bossInfo(species);
    assert.ok((info?.might ?? 0) > 1 && (info?.hpRate ?? 0) >= BOSS.hpRate, species);
    const m = createBoss({ ...at, species });
    assert.equal(m.hpRate, enemyHpRate(5) * (info?.hpRate ?? 0), species);
    for (const form of formsOf(species)) {
      assert.ok(form === species || (bossInfo(form)?.might === undefined && bossInfo(form)?.hpRate === undefined), form);
      const plain = monsterStats({ ...m, species: form, power: foePower(5) });
      assert.ok(monsterStats({ ...m, species: form }).atk > plain.atk, form);
    }
  }
});

test("3・4 階の敵は HP がさらに 1.2 倍、5 階は 2.4 倍（階に現れる雑魚・ぬし・中ボス）", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(enemyHpRate), [1, 1, 1.2, 1.2, 2.4, 2.4].map((r) => ENEMY_HP_RATE * r));
  for (const floor of [2, 3, 4, 5]) {
    const rate = enemyHpRate(floor);
    const s = createGame(7, { startFloor: floor });
    assert.ok(s.monsters.length > 0);
    for (const m of s.monsters.filter((x) => !x.lair && !x.shade && !BOSS_CHOICES.includes(x.species))) {
      assert.equal(m.hpRate, m.home ? enemyHpRate(floor) * (uniqueMidBoss(m.species)?.hpRate ?? MIDBOSS.hpRate) : rate);
      assert.equal(m.hp, monsterStats(m).hp);
    }
  }
});

test("仲間は主人公の Lv − 1 で加わる（最低 1）。HP の倍率は外れる", () => {
  assert.deepEqual([1, 2, 7].map(recruitLevel), [1, 1, 6]);
  for (const [player, foe] of [[1, 3], [2, 1], [4, 9], [9, 1]]) {
    const s = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
    s.player.level = player;
    const m = createMonster(createRng(foe), { ...at, species: "mokori", level: foe });
    for (let seed = 1; !s.offer && seed < 200; seed++) rollRecruit(s, createRng(seed), m);
    assert.ok(s.offer);
    assert.equal(s.offer.level, Math.max(1, player - 1));
    assert.ok(m.skills.every((k) => s.offer?.skills.some((o) => o.id === k.id)), "敵のときのスキルは残る");
    assert.ok(s.offer.skills.length <= SKILL_RULES.max);
    const ally = allyFromOffer(s, s.offer);
    assert.equal(ally.level, Math.max(1, player - 1));
    assert.equal(ally.hpRate, undefined);
    assert.equal(ally.hp, monsterStats(ally).hp);
  }
});

test("敵の底上げ（GD 99 章）: HP・攻撃・防御だけに掛かり、速さは変わらない。雑魚・中ボス・大ボスに付く", () => {
  for (const id of [undefined, "hard", "nushiDen"]) assert.deepEqual([1, 2, 3, 4, 5, 9].map((floor) => foePower(floor, id)), [1.38, 1.58, 1.8 * 1.03, 1.85 * 1.03, 2.01 * 1.1, 2.01 * 1.1], "底上げは全部のダンジョンで共通（GD 280 章）");
  const foe = createMonster(createRng(1), { ...at, species: "mokori", level: 6, power: foePower(3) });
  const now = monsterStats(foe);
  const plain = monsterStats({ ...foe, power: 1 });
  assert.equal(now.atk, Math.floor(plain.atk * foePower(3)));
  assert.equal(now.def, Math.floor(plain.def * foePower(3)));
  assert.equal(now.hp, Math.round(Math.floor(monsterStats({ ...foe, power: 1, hpRate: 1 }).hp * foePower(3)) * ENEMY_HP_RATE));
  assert.deepEqual([now.spd, now.luk], [plain.spd, plain.luk]);
  for (const species of BOSS_CHOICES) assert.equal(createBoss({ ...at, species }).power, foePower(5) * (bossInfo(species)?.might ?? 1), species);
  for (const m of createGame(7, { startFloor: 3 }).monsters) assert.equal(m.power, foePower(3) * (m.home || m.shade ? uniqueMidBoss(m.species)?.might ?? 1 : 1), m.species);
});

test("中ボスの HP と強さは中ボスごとの倍率（GD 116 章）: HP は 1.5 倍以上、攻撃は弱くならず、速さは変わらない", () => {
  for (const u of UNIQUE_MIDBOSSES) {
    const m = createMidBoss(createRng(1), { ...at, species: u.species, floor: u.floors.min });
    const before = monsterStats({ ...m, hpRate: enemyHpRate(u.floors.min), power: foePower(u.floors.min) });
    const now = monsterStats(m);
    assert.ok(now.hp >= before.hp * 1.45, `${u.species} ${before.hp} → ${now.hp}`);
    assert.ok(now.atk >= before.atk && now.def >= before.def);
    assert.equal(now.spd, before.spd);
  }
});
