// 射撃と足止めの技の役割と、2 種族に足した技（GD 276 章）。敵が使ったときと、仲間が使ったときの両方を見る。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRng } from "@kit/rng";
import { allyFromOffer } from "../src/core/allies.js";
import { unitPower } from "../src/core/effective.js";
import { createMonster } from "../src/core/monster.js";
import { createGame } from "../src/core/new-game.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { trySkill } from "../src/core/skill-ai.js";
import { slotSkill, tickStatus } from "../src/core/skills.js";
import { allyForm } from "../src/data/skill-roles.js";
import { LEARNSETS, skillById } from "../src/data/skills.js";
import { skillDesc } from "../src/data/skill-desc.js";
import { skillFacts } from "../src/ui/play-text.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {[number, number]} At */
const FLOOR = ["#########", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#########"];

/** 7×5 の部屋 @param {At} hero @param {At[]} allies @param {At[]} foes */
function scene(hero, allies, foes) {
  const s = fromAscii(FLOOR.map((r, y) => (y === hero[1] ? `${r.slice(0, hero[0])}@${r.slice(hero[0] + 1)}` : r)), { rooms: [{ x: 1, y: 1, w: 7, h: 5 }] });
  s.floor = 2;
  s.monsters = foes.map(([x, y], i) => Object.assign(createMonster(createRng(1), { id: 50 + i, species: "mokori", level: 20, x, y }), { hpRate: 50, skills: [] }));
  s.allies = allies.map(([x, y], i) => ({ ...allyFromOffer(s, { species: "mokori", level: 20, ivs: { hp: 5, atk: 5, def: 5, spd: 5, luk: 5 }, shiny: false, x, y, skills: [] }), id: 70 + i, useSkills: true }));
  s.player.level = 20;
  for (const u of [s.player, ...s.allies, ...s.monsters]) u.hp = unitPower(s, u).hp;
  return s;
}

/** AI に選ばせて使う。攻撃なら全部当たって会心も出ない乱数を探す @param {GameState} s @param {string} id @param {boolean} enemy 使うのが敵（50）か仲間（70）か */
function use(s, id, enemy) {
  for (let seed = 1; seed < 300; seed++) {
    const d = structuredClone(s);
    d.events = [];
    const user = enemy ? d.monsters[0] : d.allies[0];
    user.skills = [{ id, cd: 0 }];
    assert.ok(trySkill(d, createRng(seed), user), `${id} を使う`);
    const hits = d.events.flatMap((e) => (e.kind === "attack" ? [e] : []));
    if (d.status === "playing" && hits.every((e) => e.hit && !e.critical)) return { d, user, hits };
  }
  throw new Error("当たらない");
}
/** 駒のマス @param {{ x: number, y: number }} u */
const at = (u) => [u.x, u.y];

test("5 技の威力・効果・待ちのデータ", () => {
  const pick = (/** @type {string} */ id) => { const { name, desc, id: _, ...rest } = skillById(id); return rest; };
  assert.deepEqual(pick("mirrorbeam"), { kind: "ranged", power: 1, range: 4, weaken: { atk: 1, def: 0.8 }, turns: 2, cooldown: 3 });
  assert.deepEqual(pick("cardthrow"), { kind: "ranged", power: 1, range: 4, trade: { threat: 1, range: 1 }, cooldown: 3 });
  assert.deepEqual(pick("heatray"), { kind: "ranged", power: 1, range: 4, versus: { ail: "burn", power: 1.3 }, cooldown: 3 });
  assert.deepEqual(pick("stringpull"), { kind: "status", ail: "bind", range: 3, turns: 1, foeTurns: 2, pull: 1, cooldown: 6 });
  assert.deepEqual(pick("toll"), { kind: "status", ail: "bind", range: 3, turns: 2, forAlly: { range: 2, all: true, turns: 1 }, cooldown: 6 });
  for (const id of ["mirrorbeam", "cardthrow", "heatray", "stringpull", "toll"]) assert.ok(skillDesc(skillById(id)).length <= 90, id);
  assert.ok(skillFacts("toll", false).lines.some((l) => l.includes("2 マス")), "仲間が使うときの範囲を出す");
});

for (const enemy of [true, false]) {
  const who = enemy ? "敵" : "仲間";
  /** 使う者と相手 1 体。friends は使う側の味方 @param {At} from @param {At} to @param {At[]} [friends] */
  const duel = (from, to, friends = []) => (enemy ? scene(to, [], [from, ...friends]) : scene([7, 5], [from, ...friends], [to]));
  const target = (/** @type {GameState} */ d) => (enemy ? d.player : d.monsters[0]);
  const team = (/** @type {GameState} */ d) => (enemy ? d.monsters : d.allies);

  test(`${who}の鏡の光: 相手の防御 0.8 倍。2 ターンで切れる`, () => {
    const { d } = use(duel([1, 3], [4, 3]), "mirrorbeam", enemy);
    assert.deepEqual([target(d).buff?.atk, target(d).buff?.def], [1, 0.8]);
    tickStatus(d);
    assert.equal(target(d).buff?.def, 0.8);
    tickStatus(d);
    assert.equal(target(d).buff, null);
  });

  test(`${who}の熱線: 炎上中の相手にだけ威力 1.3`, () => {
    const shot = (/** @type {Partial<import("../src/core/skills.js").Ailments>} */ ail) => {
      const s = duel([1, 3], [4, 3]);
      Object.assign(target(s).ail, ail);
      const { hits } = use(s, "heatray", enemy);
      return hits[0].damage;
    };
    const plain = shot({});
    assert.equal(shot({ poison: 3 }), plain);
    assert.ok(shot({ burn: 3, burnStage: 1 }) > plain * 1.25);
  });

  test(`${who}の糸たぐり: 1 マス引き寄せて足止め。隣と、間がふさがった相手は動かさない`, () => {
    const turns = enemy ? 2 : 1; // 敵がかけたものは、そのターンの終わりにも 1 減る
    const pulled = use(duel([1, 3], [4, 3]), "stringpull", enemy).d;
    assert.deepEqual([at(target(pulled)), target(pulled).ail.bind], [[3, 3], turns]);
    const near = use(duel([1, 3], [2, 3]), "stringpull", enemy).d;
    assert.deepEqual([at(target(near)), target(near).ail.bind], [[2, 3], turns]);
    const shut = use(duel([1, 3], [4, 3], [[2, 3]]), "stringpull", enemy).d;
    assert.deepEqual([at(target(shut)), target(shut).ail.bind], [[4, 3], turns]);
  });

  test(`${who}のからくり札: 隣に相手がいて、隣の味方のほうが元気なときだけ入れ替わる`, () => {
    const base = (/** @type {number} */ mine, /** @type {number[]} */ theirs, /** @type {At} */ foe = [4, 3]) => {
      const s = duel([3, 3], foe, [[2, 2], [2, 4]]);
      [mine, ...theirs].forEach((r, i) => { const u = team(s)[i]; u.hp = Math.floor(unitPower(s, u).hp * r); });
      const { d } = use(s, "cardthrow", enemy);
      const spots = [d.player, ...d.allies, ...d.monsters].map((u) => at(u).join());
      assert.equal(new Set(spots).size, spots.length, "重ならない");
      return team(d).map(at);
    };
    assert.deepEqual(base(0.4, [0.6, 0.9]), [[2, 4], [2, 2], [3, 3]], "いちばん元気な味方");
    assert.deepEqual(base(0.4, [0.9, 0.6]), [[2, 2], [3, 3], [2, 4]]);
    assert.deepEqual(base(0.4, [0.9, 0.9], [6, 3]), [[3, 3], [2, 2], [2, 4]], "相手が隣にいない");
    const calm = duel([3, 3], [4, 3], [[2, 2]]);
    const user = team(calm)[0];
    user.skills = [{ id: "cardthrow", cd: 0 }];
    assert.equal(trySkill(calm, createRng(1), user), false, "入れ替われないなら、隣の相手には今までどおり撃たない");
  });
}

test("仲間のからくり札は、主人公とは入れ替わらない", () => {
  const s = scene([2, 3], [[3, 3]], [[4, 3], [3, 1]]);
  s.allies[0].hp = 5;
  s.allies[0].skills = [{ id: "cardthrow", cd: 0 }];
  trySkill(s, createRng(1), s.allies[0]);
  assert.deepEqual([at(s.player), at(s.allies[0])], [[2, 3], [3, 3]]);
});

test("しばり鐘: 仲間は 2 マス以内の敵すべてを 1 ターン。敵は 3 マス以内の 1 体だけを 2 ターン", () => {
  const ally = use(scene([7, 5], [[3, 3]], [[4, 3], [1, 1], [6, 3]]), "toll", false).d;
  assert.deepEqual(ally.monsters.map((m) => m.ail.bind), [1, 1, 0]);
  const foe = use(scene([4, 3], [[2, 3], [3, 4]], [[3, 3]]), "toll", true).d;
  assert.deepEqual([foe.player, ...foe.allies].map((u) => u.ail.bind).sort(), [0, 0, 2]);
  assert.equal(use(scene([6, 3], [], [[3, 3]]), "toll", true).d.player.ail.bind, 2, "3 マス先にも届く");
});

test("中ボスは糸たぐりで動かず、足止めだけかかる", () => {
  const s = scene([7, 5], [[1, 3]], [[4, 3]]);
  s.monsters[0].home = { x: 4, y: 3 };
  const { d } = use(s, "stringpull", false);
  assert.deepEqual([at(d.monsters[0]), d.monsters[0].ail.bind], [[4, 3], 1]);
});

test("合成で強めた熱線は、炎上中の威力も上がる", () => {
  const k = slotSkill({ id: "heatray", cd: 0, plus: 2 });
  assert.ok(Math.abs((k.versus?.power ?? 0) / (k.power ?? 1) - 1.3) < 1e-9 && (k.power ?? 0) > 1);
  assert.equal(allyForm(k), k, "forAlly のない技はそのまま");
});

test("ハヤブサギリとヤミノツバサの候補は 3 技。ほかの種族の候補は変わっていない（わざと変えたときは、この印も直す）", () => {
  const learn = (/** @type {string} */ id) => Object.fromEntries(LEARNSETS[id].learn.map((c) => [c.id, c.level]));
  assert.deepEqual(learn("hayabusagiri"), { divebomb: 1, peckaway: 3, windblade: 5 });
  assert.deepEqual(learn("yaminotsubasa"), { divebomb: 1, perfume: 3, darkflame: 5 });
  assert.ok(skillById("peckaway").retreat, "攻撃してから離れる技");
  const rest = Object.entries(LEARNSETS).filter(([id]) => !["hayabusagiri", "yaminotsubasa"].includes(id));
  assert.equal(createHash("sha256").update(JSON.stringify(rest)).digest("hex").slice(0, 16), "c092861b21b4f8eb");
});

test("途中セーブの仲間は、覚えた技をそのまま使える", () => {
  for (const id of ["mirrorbeam", "cardthrow", "heatray", "stringpull", "toll"]) {
    const s = scene([7, 5], [[1, 3]], [[3, 3]]);
    s.allies[0].skills = [{ id, cd: 0 }];
    const back = /** @type {any} */ (migrateSavedGame(JSON.parse(JSON.stringify(s)), 16));
    assert.ok(isSavedGame({ ...createGame(1), allies: back.allies }), id);
    assert.ok(trySkill(back, createRng(1), back.allies[0]), id);
  }
});
