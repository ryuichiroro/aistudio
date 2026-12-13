import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createMidBoss, monsterStats, speciesForFloor } from "../src/core/monster.js";
import { pickMidBoss } from "../src/core/midboss-ai.js";
import { stairsSealed } from "../src/core/units.js";
import { ivTotal, rankOf } from "../src/core/stats.js";
import { MIDBOSS } from "../src/data/rules.js";
import { UNIQUE_MIDBOSSES, uniqueMidBoss } from "../src/data/midbosses.js";
import { SPECIES } from "../src/data/monsters.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/**
 * 部屋の中ほどに中ボスを置いた state（主人公は西の端）。
 * @param {string} species
 * @param {{ x: number, y: number }} at
 * @param {string[]} [rows]
 * @returns {GameState}
 */
function withBoss(species, at, rows = ["############", "#@.........#", "#..........#", "#..........#", "#..........#", "############"]) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  const m = createMidBoss(createRng(3), { id: 50, species, floor: 3, x: at.x, y: at.y });
  m.skills = []; // スキルを使わせず、戦い方だけを見る
  m.ivs.spd = 0; // Lv 1 の主人公に 2 回行動しないように
  s.monsters = [m];
  s.nextId = 60;
  s.player.hp = 999;
  return s;
}
const heal = (/** @type {GameState} */ s) => ({ ...s, player: { ...s.player, hp: 999 } });

test("専用の中ボスは 12 体（1〜4 階に 3 体ずつ）: 通常の出現には出ず、色違いにならず、専用スキルを持つ", () => {
  assert.equal(UNIQUE_MIDBOSSES.length, 12);
  assert.equal(new Set(UNIQUE_MIDBOSSES.map((u) => u.style)).size, 12, "戦い方はみな違う");
  for (let f = 1; f <= 4; f++) assert.equal(UNIQUE_MIDBOSSES.filter((u) => u.floors.min === f && u.floors.max === f).length, 3, `${f}F に 3 体`);
  for (const u of UNIQUE_MIDBOSSES) {
    const sp = SPECIES.find((s) => s.id === u.species);
    assert.ok(sp?.unique && sp.recruitRate === 0, u.species);
    for (let f = 1; f <= 5; f++) assert.ok(!speciesForFloor(f).includes(u.species), "通常の出現には出ない");
    const m = createMidBoss(createRng(1), { id: 1, species: u.species, floor: u.floors.min, x: 0, y: 0 });
    assert.equal(m.shiny, false);
    assert.ok(m.skills.length >= 1, `${u.species} の専用スキル`);
  }
});

test("選ばれ方: 同じ乱数なら同じ。その階の 3 体だけから選ばれ、3 体とも出る（雑魚の強化版は出ない）", () => {
  for (let floor = 1; floor <= 4; floor++) {
    const picks = new Set();
    for (let seed = 1; seed <= 300; seed++) {
      const a = pickMidBoss(createRng(seed), floor);
      assert.equal(pickMidBoss(createRng(seed), floor), a);
      const u = uniqueMidBoss(a);
      assert.ok(u && floor >= u.floors.min && floor <= u.floors.max, `${floor}F に ${a}`);
      picks.add(a);
    }
    assert.equal(picks.size, 3, `${floor}F で 3 体とも選ばれる`);
  }
  const g = createGame(4, { startFloor: 3, midboss: "yuragi", nearMidboss: true });
  assert.equal(g.monsters.find((m) => m.home)?.species, "yuragi", "開発用の指定");
});

test("分裂: HP が半分以下になると同じ持ち場の 2 体に分かれ（1 回だけ）、全部倒すまで封印は解けず、最後の 1 体が落とす", () => {
  let s = withBoss("wakaremochi", { x: 6, y: 2 });
  const whole = monsterStats(s.monsters[0]).hp;
  const boss = s.monsters[0];
  boss.alert = 0;
  boss.hp = Math.floor(monsterStats(boss).hp * 0.5);
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters.length, 2);
  assert.ok(s.monsters.every((m) => m.home && m.home.x === 6 && m.home.y === 2 && m.split));
  for (const m of s.monsters) assert.deepEqual([m.hp, Math.abs(monsterStats(m).hp - whole / 2) <= 0.5], [monsterStats(m).hp, true], "最大 HP は半分で、満タン");
  assert.match(s.log.join("\n"), /2 つに分かれた/);
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters.length, 2, "2 回目は分かれない");
  const first = { ...s, monsters: s.monsters.slice(1) };
  assert.ok(stairsSealed(first), "1 体残っていれば封印のまま");
  // 主人公の隣に置いて 1 体ずつ倒す（外れたらもう一度）
  let t = structuredClone(s);
  t.player = { ...t.player, x: 5, y: 2, level: 30, hp: 999 };
  const hit = (/** @type {GameState} */ st, /** @type {number} */ id) => {
    for (let i = 0; i < 30 && st.monsters.some((m) => m.id === id); i++) {
      st.monsters = st.monsters.map((m) => (m.id === id ? { ...m, x: 6, y: 2, hp: 1 } : m.home ? { ...m, x: 6, y: 4, sleep: 99 } : m));
      st = heal(reduce(st, { type: "move", dir: "e" }));
    }
    return st;
  };
  t = hit(t, t.monsters[0].id);
  assert.equal(t.monsters.filter((m) => m.home).length, 1);
  assert.equal(t.items.length, 0, "1 体目は落とさない");
  t = hit(t, /** @type {any} */ (t.monsters.find((m) => m.home)).id);
  assert.ok(!stairsSealed(t), "全部倒すと封印が解ける");
  assert.equal(t.items.length, 1, "最後の 1 体が落とす");
  assert.ok(uniqueMidBoss("wakaremochi")?.drops.some((d) => d.id === t.items[0].kind), "専用の表から落とす");
});

test("手下を呼ぶ: 気づいてから interval ターンごとに隣へ呼び、minions 体まで", () => {
  const u = /** @type {NonNullable<ReturnType<typeof uniqueMidBoss>>} */ (uniqueMidBoss("yobigane"));
  let s = withBoss("yobigane", { x: 9, y: 3 });
  /** @type {number[]} */
  const calledAt = [];
  for (let i = 0; i < 40 && s.status === "playing"; i++) {
    const before = s.monsters.filter((m) => m.by === 50).length;
    s = heal(reduce(s, { type: "wait" }));
    for (const m of s.monsters) if (!m.home) m.sleep = 99; // 手下は眠らせて数だけを見る
    const after = s.monsters.filter((m) => m.by === 50).length;
    if (after > before) {
      calledAt.push(i);
      const called = s.monsters.filter((m) => m.by === 50).at(-1);
      assert.equal(chebyshev(/** @type {any} */ (called), s.monsters[0]), 1, "隣に呼ぶ");
    }
  }
  assert.equal(calledAt.length, u.minions);
  for (let k = 1; k < calledAt.length; k++) assert.equal(calledAt[k] - calledAt[k - 1], u.interval, "間隔");
  assert.ok(s.monsters.filter((m) => m.by === 50).every((m) => !m.home), "手下は封印に関わらない");
});

test("ワープ: 隣に来られたら持ち場から leash 以内の、相手からいちばん遠い空いた床へ移る。クールタイム中は移らない", () => {
  const u = /** @type {NonNullable<ReturnType<typeof uniqueMidBoss>>} */ (uniqueMidBoss("yuragi"));
  let s = withBoss("yuragi", { x: 6, y: 2 });
  const home = { x: 6, y: 2 };
  s.monsters[0].alert = 0;
  s.player = { ...s.player, x: 5, y: 2 };
  s = heal(reduce(s, { type: "wait" }));
  const m = s.monsters[0];
  assert.ok(chebyshev(m, home) <= MIDBOSS.leash, "持ち場から離れすぎない");
  assert.equal(chebyshev(m, s.player), 3, "相手からいちばん遠い（leash の範囲で）");
  assert.match(s.log.join("\n"), /離れた所に現れた/);
  assert.ok((m.charge ?? 0) >= (u.cooldown ?? 0) - 1, "クールタイムが始まる（素早いので同じターンの 2 回目で 1 減ることがある）");
  s.player = { ...s.player, x: m.x - 1, y: m.y };
  const at = { x: m.x, y: m.y };
  s = heal(reduce(s, { type: "wait" }));
  assert.deepEqual({ x: s.monsters[0].x, y: s.monsters[0].y }, at, "クールタイム中は移らない");
  const away = withBoss("yuragi", { x: 9, y: 2 });
  away.monsters[0].alert = 0;
  const after = reduce(away, { type: "wait" });
  assert.equal(after.monsters[0].x, 9, "自分から歩いて寄らない");
});

test("中ボスの個体値は高めに出る: 合計の平均は 46 以上で、ランク C 以下は少ない。素早さはふつうの出方のまま（GD 110 章）", () => {
  const rng = createRng(11);
  const n = 2000;
  const all = Array.from({ length: n }, () => createMidBoss(rng, { id: 1, species: UNIQUE_MIDBOSSES[0].species, floor: 2, x: 0, y: 0 }).ivs);
  assert.ok(all.reduce((sum, v) => sum + ivTotal(v), 0) / n >= 46);
  assert.ok(Math.abs(all.reduce((sum, v) => sum + v.spd, 0) / n - 7.5) < 0.5);
  assert.ok(all.filter((v) => ["C", "D"].includes(rankOf(v))).length / n < 0.2);
  assert.ok(all.every((v) => Object.values(v).every((x) => x >= 0 && x <= 15)));
});
