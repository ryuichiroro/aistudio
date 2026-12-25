// 中ボスの範囲技と近接技の役割（GD 275 章）。敵が使ったときと、仲間が使ったときの両方を見る。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRng } from "@kit/rng";
import { allyFromOffer } from "../src/core/allies.js";
import { unitPower } from "../src/core/effective.js";
import { createMonster } from "../src/core/monster.js";
import { createGame } from "../src/core/new-game.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { chooseSkill, trySkill, useSkill } from "../src/core/skill-ai.js";
import { slotSkill, tickStatus } from "../src/core/skills.js";
import { ELITES } from "../src/data/elites.js";
import { SKILLS, skillById } from "../src/data/skills.js";
import { skillDesc } from "../src/data/skill-desc.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
const ROLES = ["dustup", "strawsweep", "bellybump", "hammer", "lidbite", "shellpress", "mochislam"];
const AIMED = ["mirrorbeam", "cardthrow", "heatray", "stringpull", "toll"]; // test/skill-aimed.test.js
const FLOOR = ["#########", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#########"];

/** 7×5 の部屋。主人公は hero、仲間は allies、敵は foes のマス。HP は減っても倒れない @param {[number, number]} hero @param {[number, number][]} allies @param {[number, number][]} foes */
function scene(hero, allies, foes) {
  const rows = FLOOR.map((r, y) => (y === hero[1] ? `${r.slice(0, hero[0])}@${r.slice(hero[0] + 1)}` : r));
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 7, h: 5 }] });
  s.floor = 2;
  s.player.hp = 9000;
  s.monsters = foes.map(([x, y], i) => Object.assign(createMonster(createRng(1), { id: 50 + i, species: "mokori", level: 20, x, y }), { hp: 9000, skills: [] }));
  s.allies = allies.map(([x, y], i) => ({ ...allyFromOffer(s, { species: "mokori", level: 20, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, x, y, skills: [] }), id: 70 + i, hp: 9000, useSkills: true }));
  return s;
}

/** AI に選ばせて使う。全部当たって会心も出ない乱数を探す @param {GameState} s @param {string} id @param {boolean} enemy 使うのが敵（50）か仲間（70）か */
function use(s, id, enemy) {
  for (let seed = 1; seed < 300; seed++) {
    const d = structuredClone(s);
    d.events = [];
    const user = enemy ? d.monsters[0] : d.allies[0];
    user.skills = [{ id, cd: 0 }];
    assert.ok(trySkill(d, createRng(seed), user), `${id} を使う`);
    const hits = d.events.flatMap((e) => (e.kind === "attack" ? [e] : []));
    if (hits.length > 0 && hits.every((e) => e.hit && !e.critical)) return { d, user, hits, crashes: d.events.filter((e) => e.kind === "crash") };
  }
  throw new Error("当たらない");
}

/** 使う者 u が中央、相手 t が右隣の場面と、相手の取り出し方 @param {boolean} enemy @param {[number, number][]} [friends] 使う側の味方 */
function duel(enemy, friends = []) {
  return enemy ? { s: scene([4, 3], [], [[3, 3], ...friends]), target: (/** @type {GameState} */ d) => d.player }
    : { s: scene([1, 1], [[3, 3], ...friends], [[4, 3]]), target: (/** @type {GameState} */ d) => d.monsters[0] };
}

test("7 技の威力・効果・待ちのデータ", () => {
  const pick = (/** @type {string} */ id) => { const { name, kind, desc, id: _, ...rest } = skillById(id); return rest; };
  assert.deepEqual(pick("dustup"), { power: 0.8, ail: "haze", turns: 2, cooldown: 4 });
  assert.deepEqual(pick("strawsweep"), { power: 0.8, push: 1, bump: 2, cooldown: 4 });
  assert.deepEqual(pick("bellybump"), { power: 1.2, push: 1, bump: 2, cooldown: 3 });
  assert.deepEqual(pick("hammer"), { power: 1.2, pierceDef: 1, cooldown: 3 });
  assert.deepEqual(pick("lidbite"), { power: 1.3, pincer: 1.8, cooldown: 3 });
  assert.deepEqual(pick("shellpress"), { power: 1.2, brace: { buff: { atk: 1, def: 1.3 }, range: 1, turns: 2 }, cooldown: 3 });
  assert.deepEqual(pick("mochislam"), { power: 1.3, weaken: { atk: 0.8, def: 1 }, turns: 2, cooldown: 3 });
  const longest = Math.max(...SKILLS.filter((k) => !ROLES.includes(k.id)).map((k) => skillDesc(k).length));
  for (const id of ROLES) assert.ok(skillDesc(skillById(id)).length <= longest && skillById(id).desc.includes(`攻撃 ×${skillById(id).power?.toFixed(1)}`), id);
});

for (const enemy of [true, false]) {
  const who = enemy ? "敵" : "仲間";
  /** 周りの 2 体が当たる場面 @param {[number, number]} a @param {[number, number]} b @param {[number, number]} [at] */
  const crowd = (a, b, at = [3, 3]) => (enemy ? scene(a, [b], [at]) : scene([7, 5], [at], [a, b]));
  const both = (/** @type {GameState} */ d) => (enemy ? [d.player, d.allies[0]] : d.monsters);

  test(`${who}の土けむり: 周りの相手をかすみにする`, () => {
    for (const u of both(use(crowd([4, 3], [2, 3]), "dustup", enemy).d)) assert.equal(u.ail.haze, 2);
  });

  test(`${who}のわら払い: 1 マス外へ押す。壁なら足止めが 1 回。並びを逆にしても同じ`, () => {
    const open = use(crowd([4, 4], [2, 3]), "strawsweep", enemy);
    assert.deepEqual(both(open.d).map((u) => [u.x, u.y, u.ail.bind]), [[5, 5, 0], [1, 3, 0]]);
    assert.equal(open.crashes.length, 0);
    const wall = use(crowd([3, 1], [4, 2], [3, 2]), "strawsweep", enemy);
    assert.deepEqual(both(wall.d).map((u) => [u.x, u.y, u.ail.bind]), [[3, 1, 2], [5, 2, 0]]);
    assert.equal(wall.crashes.length, 1);
    const s = crowd([4, 4], [2, 3]);
    const user = enemy ? s.monsters[0] : s.allies[0];
    user.skills = [{ id: "strawsweep", cd: 0 }];
    const run = (/** @type {boolean} */ flip) => {
      const d = structuredClone(s);
      const targets = both(d);
      useSkill(d, createRng(3), enemy ? d.monsters[0] : d.allies[0], { slot: 0, targets: flip ? [...targets].reverse() : targets }, enemy);
      return d;
    };
    assert.deepEqual(run(true), run(false));
  });

  test(`${who}の腹打ち: 1 マス押す。壁なら足止めが 1 回`, () => {
    const { s, target } = duel(enemy);
    const open = use(s, "bellybump", enemy);
    assert.deepEqual([target(open.d).x, target(open.d).ail.bind, open.crashes.length], [5, 0, 0]);
    const edge = enemy ? scene([7, 3], [], [[6, 3]]) : scene([1, 1], [[6, 3]], [[7, 3]]);
    const wall = use(edge, "bellybump", enemy);
    assert.deepEqual([target(wall.d).x, target(wall.d).ail.bind, wall.crashes.length], [7, 2, 1]);
  });

  test(`${who}の鎚打ち: 相手の防御を上げてもダメージが同じ`, () => {
    const { s, target } = duel(enemy);
    const plain = use(s, "hammer", enemy).hits[0].damage;
    target(s).buff = { atk: 1, def: 3, turns: 9 };
    assert.equal(use(s, "hammer", enemy).hits[0].damage, plain);
  });

  test(`${who}のふた噛み: 反対側に味方がいるときだけ ×1.8。はさめる相手を先に狙う`, () => {
    const damage = (/** @type {[number, number][]} */ friends) => use(duel(enemy, friends).s, "lidbite", enemy).hits[0].damage;
    const alone = damage([]);
    const { s } = duel(enemy);
    const atk = unitPower(s, enemy ? s.monsters[0] : s.allies[0]).atk;
    assert.ok(damage([[5, 3]]) - alone >= Math.floor(atk * 0.5 * 1.3 * 0.875) - 1, "はさむと強い");
    assert.equal(damage([[5, 4]]), alone, "ずれていれば変わらない");
    const two = enemy ? scene([4, 3], [[2, 2]], [[3, 3], [1, 1]]) : scene([1, 1], [[3, 3]], [[4, 3], [2, 2]]); // 斜めの相手だけはさめる。仲間のほうの味方は主人公
    const user = enemy ? two.monsters[0] : two.allies[0];
    user.skills = [{ id: "lidbite", cd: 0 }];
    const party = [two.player, ...two.allies];
    const choice = enemy ? chooseSkill(two, user, party, two.monsters) : chooseSkill(two, user, two.monsters, party);
    assert.deepEqual(choice?.targets.map((t) => [t.x, t.y]), [[2, 2]]);
  });

  test(`${who}の甲羅おし: 自分と隣の味方だけ防御 1.3 倍。2 ターンで切れる`, () => {
    const { d, user } = use(duel(enemy, [[2, 3], [1, 5]]).s, "shellpress", enemy);
    const team = enemy ? d.monsters : d.allies;
    assert.deepEqual(team.map((u) => u.buff?.def), [1.3, 1.3, undefined]);
    tickStatus(d);
    assert.equal(user.buff?.def, 1.3);
    tickStatus(d);
    assert.equal(user.buff, null);
  });

  test(`${who}のもち落とし: 相手の攻撃 0.8 倍。2 ターンで切れる`, () => {
    const { s, target } = duel(enemy);
    const { d } = use(s, "mochislam", enemy);
    assert.equal(target(d).buff?.atk, 0.8);
    tickStatus(d);
    assert.equal(target(d).buff?.atk, 0.8);
    tickStatus(d);
    assert.equal(target(d).buff, null);
  });
}

test("中ボスは押せず、ぶつかりもしない。かすみは半分のターン", () => {
  const { s } = duel(false);
  s.monsters[0].home = { x: 4, y: 3 };
  const { d, crashes } = use(s, "bellybump", false);
  assert.deepEqual([d.monsters[0].x, d.monsters[0].ail.bind, crashes.length], [4, 0, 0]);
  const pair = scene([7, 5], [[3, 3]], [[4, 3], [2, 3]]);
  pair.monsters[0].home = { x: 4, y: 3 };
  assert.deepEqual(use(pair, "dustup", false).d.monsters.map((m) => m.ail.haze), [1, 2]);
});

test("合成で強めたふた噛みは、はさんだときの威力も上がる", () => {
  const k = slotSkill({ id: "lidbite", cd: 0, plus: 2 });
  assert.ok(Math.abs((k.pincer ?? 0) / (k.power ?? 1) - 1.8 / 1.3) < 1e-9 && (k.power ?? 0) > 1.3);
});

test("途中セーブの仲間は、覚えた技をそのまま使える", () => {
  for (const id of ROLES) {
    const s = scene([1, 1], [[3, 3]], [[4, 3], [2, 3]]);
    s.allies[0].skills = [{ id, cd: 0 }];
    const back = /** @type {any} */ (migrateSavedGame(JSON.parse(JSON.stringify(s)), 16));
    assert.ok(isSavedGame({ ...createGame(1), allies: back.allies }), id);
    assert.ok(trySkill(back, createRng(1), back.allies[0]), id);
  }
});

test("役割を分けた技と特殊個体の強化技（GD 277 章）のほかは、数値が変わっていない（わざと変えたときは、この印も直す）", () => {
  const rest = SKILLS.filter((k) => ![...ROLES, ...AIMED].includes(k.id) && !Object.values(ELITES).some((e) => e.id === k.id)).map(({ name, desc, ...numbers }) => numbers);
  assert.equal(createHash("sha256").update(JSON.stringify(rest)).digest("hex").slice(0, 16), "fe834b13cb7a8953");
});
