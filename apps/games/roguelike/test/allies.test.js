import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce, createGame } from "../src/core/reduce.js";
import { allyBoost, allyFromOffer, recruitChance } from "../src/core/allies.js";
import { uniformIvs } from "../src/core/stats.js";
import { scoreOf } from "../src/core/progress.js";
import { monsterStats } from "../src/core/monster.js";
import { tickSurvival } from "../src/core/survival.js";
import { RECRUIT, ALLY, EXP_SHARE, MIDBOSS_ALLY, RARE_ALLY } from "../src/data/rules.js";
import { TILE } from "../src/data/dungeon.js";
import { fromAscii, onOpenStairs } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };

/**
 * 東の敵を 1 回で倒せる state（敵の HP 1、個体値は ivs）。
 * @param {number} rngState
 * @param {string[]} [rows]
 * @param {number} [ivs]
 */
function killSetup(rngState, rows = ["#########", "#.......#", "#..@m...#", "#.......#", "#########"], ivs = 9) {
  const s = fromAscii(rows, { ...ROOM, rngState, ivs });
  s.monsters[0].hp = 1;
  s.monsters[0].shiny = true;
  return s;
}

/**
 * 仲間の申し出が出る rngState を探して、倒した直後の state を返す。
 * @param {string[]} [rows]
 * @returns {GameState}
 */
function killWithOffer(rows) {
  for (let r = 1; r < 1000; r++) {
    const after = reduce(killSetup(r, rows), { type: "move", dir: "e" });
    if (after.offer) return after;
  }
  throw new Error("申し出が出ない");
}

test("仲間になる確率 = 種族の仲間率 + プレイヤー Lv × 0.5% + 招き笛、上限 75%、ボスは 0", () => {
  assert.ok(Math.abs(recruitChance("mokori", 1, 0) - 0.305) < 1e-9);
  assert.ok(Math.abs(recruitChance("tsunousa", 10, 0.25) - (0.25 + 0.05 + 0.25)) < 1e-9);
  assert.ok(Math.abs(recruitChance("mokori", 30, 0.25) - 0.70) < 1e-9);
  assert.equal(recruitChance("mokori", 30, 0.5), RECRUIT.max);
  assert.equal(recruitChance("ooguro", 30, 0.25), 0);
});

test("倒したときの判定は式どおりの割合で成功する", () => {
  let offers = 0;
  let kills = 0;
  for (let r = 1; r <= 2000; r++) {
    const after = reduce(killSetup(r), { type: "move", dir: "e" });
    if (after.kills === 0) continue;
    kills += 1;
    if (after.offer) offers += 1;
  }
  assert.ok(Math.abs(offers / kills - recruitChance("mokori", 1, 0) * RECRUIT.aloneRate) < 0.04, `${offers}/${kills}`);
});

test("加えると倒した場所に HP 全快で加わり、個体値・色違い・Lv を引き継ぐ。返事はターンを使わない", () => {
  const s = killWithOffer();
  assert.deepEqual(reduce(s, { type: "move", dir: "w" }), s, "返事待ちの間はほかの行動をしない");
  assert.equal(reduce(s, { type: "wait" }), s);
  const joined = reduce(s, { type: "recruit", accept: true });
  assert.equal(joined.allies.length, 1);
  const a = joined.allies[0];
  assert.deepEqual([a.species, a.level, a.shiny, a.ivs], ["mokori", 1, true, { hp: 9, atk: 9, def: 9, spd: 9, luk: 9 }]);
  assert.equal(a.hp, monsterStats(a).hp);
  assert.deepEqual({ x: a.x, y: a.y }, { x: s.offer?.x, y: s.offer?.y });
  assert.equal(joined.turn, s.turn);
  assert.equal(joined.recruits, 1);
  assert.equal(joined.offer, null);
  assert.match(joined.log.at(-1) ?? "", /仲間に加わった/);
  assert.deepEqual(JSON.parse(JSON.stringify(joined)), joined);
});

test("断ると加わらない", () => {
  const declined = reduce(killWithOffer(), { type: "recruit", accept: false });
  assert.deepEqual(declined.allies, []);
  assert.equal(declined.recruits, 0);
  assert.equal(declined.offer, null);
});

test("ボスは仲間にならない", () => {
  for (let r = 1; r <= 50; r++) {
    const s = fromAscii(["######", "#.@B.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }], rngState: r });
    s.monsters[0].hp = 1;
    const after = reduce(s, { type: "move", dir: "e" });
    assert.equal(after.offer, null);
  }
});

test("倒すと仲間も経験値（others の割合）を得てレベルアップし、最大 HP が増えた分回復する", () => {
  const s = fromAscii(["#########", "#.M.....#", "#..@m...#", "#.......#", "#########"], { ...ROOM, level: 5 });
  s.monsters[0].hp = 1;
  s.allies = s.allies.map((a) => ({ ...a, level: 1, hp: monsterStats({ ...a, level: 1 }).hp }));
  let after = s;
  for (let r = 1; after.kills === 0; r++) after = reduce({ ...s, rngState: r }, { type: "move", dir: "e" });
  const a = after.allies[0];
  assert.equal(a.exp, Math.floor(2 * 5 * EXP_SHARE.others));
  assert.equal(a.level, 2);
  assert.ok(after.log.some((l) => l.includes("Lv 2 になった")));
});

test("仲間のいるマスへ移動すると位置を入れ替える", () => {
  const s = fromAscii(["######", "#.@M.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  const after = reduce(s, { type: "move", dir: "e" });
  assert.deepEqual([after.player.x, after.allies[0].x], [3, 2]);
});

test("階を移ると仲間は全員ついてきて、プレイヤーの近くに立つ", () => {
  let s = onOpenStairs(createGame(21));
  const base = fromAscii(["####", "#MU#", "####"]).allies;
  s = { ...s, allies: base };
  const next = reduce(s, { type: "descend" });
  assert.equal(next.allies.length, 2);
  for (const a of next.allies) {
    assert.ok(Math.max(Math.abs(a.x - next.player.x), Math.abs(a.y - next.player.y)) <= ALLY.placeRadius);
    assert.notEqual(next.map.tiles[a.y * next.map.width + a.x], TILE.wall);
  }
});

test("仲間は満腹度 0 でも自然回復する", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  s.player.satiety = 0;
  s.allies[0].hp = 1;
  for (let t = 1; t <= 300; t++) { s.turn = t; tickSurvival(s); if (s.status !== "playing") s.player.hp = 99; s.status = "playing"; }
  assert.equal(s.allies[0].hp, monsterStats(s.allies[0]).hp);
});

test("スコアに仲間にした数 × 20 が入る", () => {
  assert.equal(scoreOf({ floor: 2, kills: 3, recruits: 2, status: "dead" }), 200 + 15 + 40);
});

test("仲間になった中ボスは、HP がとくに高く、攻撃と防御も少し高い。Lv が上がっても続き、ふつうの種族は変わらない（GD 155 章）", () => {
  const offer = (/** @type {string} */ species) => ({ species, level: 4, ivs: uniformIvs(8), shiny: false, x: 1, y: 1, skills: [] });
  const boss = allyFromOffer({ nextId: 1 }, offer("tamezuchi"));
  const plain = (/** @type {number} */ level) => monsterStats({ species: "tamezuchi", ivs: uniformIvs(8), level });
  for (const level of [4, 9]) {
    const now = monsterStats({ ...boss, level });
    assert.equal(now.hp, Math.round(Math.floor(plain(level).hp * MIDBOSS_ALLY.power) * MIDBOSS_ALLY.hpRate));
    assert.equal(now.atk, Math.floor(plain(level).atk * MIDBOSS_ALLY.power));
    assert.ok(now.def >= plain(level).def && now.spd === plain(level).spd);
  }
  assert.equal(boss.hp, monsterStats(boss).hp, "満タンで加わる");
  assert.deepEqual(monsterStats(allyFromOffer({ nextId: 1 }, offer("iwaguma"))), monsterStats({ species: "iwaguma", ivs: uniformIvs(8), level: 4 }));
});

test("色違いとぬしは仲間になると HP・攻撃・防御が高い（重なれば掛け合わせ）。速さと運は同じ。ぬし専用モンスターにはぬしの分が付かない（GD 169 章）", () => {
  const ivs = { hp: 9, atk: 9, def: 9, spd: 9, luk: 9 };
  const join = (/** @type {object} */ more) => allyFromOffer({ nextId: 9 }, { species: "mokori", level: 10, ivs, shiny: false, x: 0, y: 0, skills: [], ...more });
  const plain = monsterStats(join({}));
  const { shiny, nushi } = RARE_ALLY;
  for (const [more, power, hpRate] of /** @type {[object, number, number][]} */ ([[{ shiny: true }, shiny.power, shiny.hpRate], [{ nushi: true, title: 0 }, nushi.power, nushi.hpRate], [{ shiny: true, nushi: true, title: 0 }, shiny.power * nushi.power, shiny.hpRate * nushi.hpRate]])) {
    const ally = join(more);
    const now = monsterStats(ally);
    assert.equal(now.hp, Math.round(Math.floor(plain.hp * power) * hpRate));
    assert.equal(now.atk, Math.floor(plain.atk * power));
    assert.equal(now.def, Math.floor(plain.def * power));
    assert.deepEqual([now.spd, now.luk], [plain.spd, plain.luk]);
    assert.equal(ally.hp, now.hp, "満タンで加わる");
    assert.ok(monsterStats({ ...ally, level: 11 }).hp >= now.hp, "Lv が上がっても続く");
  }
  assert.deepEqual(allyBoost({ species: "bargrea", shiny: false, nushi: true }), { power: 1, hpRate: 1 });
});
