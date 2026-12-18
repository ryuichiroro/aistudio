import { test } from "node:test";
import assert from "node:assert/strict";
import { delta } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createBoss, monsterStats } from "../src/core/monster.js";
import { lightCandles, setupBossRoom } from "../src/core/boss-ai.js";
import { flinchBoss } from "../src/core/boss-gimmicks.js";
import { bossHint } from "../src/core/boss-hint.js";
import { unlockGate } from "../src/core/boss-gate.js";
import { damageEnemy } from "../src/core/actions.js";
import { sightLimit } from "../src/core/vision.js";
import { isSavedGame } from "../src/core/save.js";
import { AWAKEN_AT, BOSS_CHOICES, BOSS_GATES, bossInfo, formsOf } from "../src/data/bosses.js";
import { FLOORS } from "../src/data/rules.js";
import { speciesById } from "../src/data/monsters.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { BOSS_SONGS } from "../src/data/music/index.js";
import { FORM_AURA } from "../src/data/board-view.js";
import { DEX_DESC } from "../src/data/dex.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
/** @typedef {import("../src/data/bosses.js").BossInfo} BossInfo */

const ROWS = ["##############", "#............#", "#............#", "#............#", "#............#", "#............#", "##############"];
const ROOM = { x: 1, y: 1, w: 12, h: 5 };

/**
 * ボス部屋に入ったあとの state（ボスのスキルは外して、ギミックだけを見る）。
 * @param {string} species
 * @param {{ x: number, y: number }} at
 * @param {{ x: number, y: number }} player
 * @returns {GameState}
 */
function arena(species, at, player) {
  const s = fromAscii(ROWS, { rooms: [ROOM] });
  const boss = createBoss({ id: 50, species, x: at.x, y: at.y });
  boss.skills = [];
  s.monsters = [boss];
  s.nextId = 60;
  s.bossRoom = { ...ROOM };
  s.bossMet = true;
  s.player = { ...s.player, x: player.x, y: player.y, hp: 999, level: 20 };
  setupBossRoom(s, ROOM, boss);
  return s;
}
const info = (/** @type {string} */ id) => /** @type {BossInfo} */ (bossInfo(id));
const heal = (/** @type {GameState} */ s) => ({ ...s, player: { ...s.player, hp: 999 } });
const log = (/** @type {GameState} */ s) => s.log.join("\n");
/** draft を直接たたく（damageEnemy は draft を書き換える） */
const hit = (/** @type {GameState} */ s, /** @type {number} */ damage) => { const d = structuredClone(s); damageEnemy(d, createRng(1), d.monsters[0], damage, d.player); return d; };

test("関門: HP は 2/3・1/3 で止まり、解くまで削れない。解けば半分で進化し、次の関門まで削れ、最後は倒せる", () => {
  let s = arena("ooguro", { x: 9, y: 3 }, { x: 2, y: 3 });
  s.monsters[0].armor = 0;
  const max = monsterStats(s.monsters[0]).hp;
  s = hit(s, 9999);
  assert.equal(s.monsters[0].hp, Math.ceil(max * BOSS_GATES[0]));
  assert.equal(s.monsters[0].locked, true);
  assert.match(log(s), /守りが固まった/);
  assert.equal(hit(s, 9999).monsters[0].hp, s.monsters[0].hp, "止まっている間は削れない");
  unlockGate(s, s.monsters[0]);
  assert.match(log(s), /守りが崩れた/);
  s = hit(s, 9999);
  assert.equal(s.monsters[0].hp, Math.ceil(max * AWAKEN_AT), "半分で止まって進化する");
  assert.equal(s.monsters[0].species, "ooguro2");
  assert.ok(!s.monsters[0].locked, "進化では固まらない");
  s = hit(s, 9999);
  assert.equal(s.monsters[0].hp, Math.ceil(max * BOSS_GATES[1]), "次の関門で止まる");
  unlockGate(s, s.monsters[0]);
  s = hit(s, 9999);
  assert.equal(s.status, "cleared");
});

test("鎧: 鎧があるうちはダメージが小さい。予告した列を突進し、かわすと壁で気絶して鎧が 1 層はがれ、関門が解ける。当たれば止まる", () => {
  const i = info("ooguro");
  let s = arena("ooguro", { x: 10, y: 3 }, { x: 3, y: 3 });
  assert.equal(s.monsters[0].armor, i.layers);
  assert.equal(hit(s, 100).monsters[0].hp, monsterStats(s.monsters[0]).hp - Math.floor(100 * (i.armorRate ?? 1)), "鎧で小さく");
  s.monsters[0].locked = true;
  s.monsters[0].charge = (i.every ?? 1) - 1;
  s = reduce(s, { type: "wait" });
  const omen = s.monsters[0].omen;
  assert.ok(omen && omen.cells.slice(0, omen.cells.length - (omen.rocks?.length ?? 0)).every((c) => c.y === 3) && omen.cells.some((c) => c.x === 3), "主人公のいる列が光る");
  const dodged = reduce(s, { type: "move", dir: "n" });
  assert.match(log(dodged), /壁に激突/);
  assert.equal(dodged.monsters[0].x, 1, "壁まで突進する");
  assert.equal(dodged.monsters[0].armor, (i.layers ?? 0) - 1);
  assert.ok(dodged.monsters[0].sleep > 0, "気絶する");
  assert.ok(!dodged.monsters[0].locked, "関門が解ける");
  const stayed = reduce(s, { type: "wait" });
  assert.ok(stayed.player.hp < 999, "かわさなければ当たる");
  assert.equal(stayed.monsters[0].armor, i.layers, "当たったら鎧ははがれない");
});

test("風: 風向きを知らせ、次のターンに全員を押し流す", () => {
  const i = info("nagihara");
  let s = arena("nagihara", { x: 11, y: 5 }, { x: 6, y: 3 });
  s.monsters[0].gust = (i.windEvery ?? 1) - 1;
  s.monsters[0].charge = 99; // 範囲攻撃はしばらくしない
  s = reduce(s, { type: "wait" });
  const wind = s.monsters[0].wind;
  assert.ok(wind, "風向きを知らせる");
  const from = { x: s.player.x, y: s.player.y };
  s = reduce(s, { type: "wait" });
  const v = delta(wind.dir);
  assert.ok((s.player.x - from.x) * v.x + (s.player.y - from.y) * v.y >= 1, "風下へ押される");
  assert.match(log(s), /押し流された/);
});

test("3 形態: 繭は卵を産み、卵は育つとかえる（踏めばつぶせる）。関門ごとに羽化 → 女王。女王の鱗粉で視界が狭まる", () => {
  const i = info("mayunonushi");
  let s = arena("mayunonushi", { x: 10, y: 3 }, { x: 2, y: 3 });
  s.monsters[0].gust = (i.every ?? 1) - 1;
  s = reduce(s, { type: "wait" });
  const egg = s.marks?.find((k) => k.kind === "egg");
  assert.ok(egg, "卵を産む");
  assert.match(log(s), /卵を産み落とした/);
  let h = s;
  for (let t = 0; t < (i.hatch ?? 0) + 1 && !h.monsters.some((m) => m.by === 50); t++) h = heal(reduce({ ...h, monsters: h.monsters.map((m) => (m.id === 50 ? { ...m, gust: 0 } : m)) }, { type: "wait" }));
  assert.ok(h.monsters.some((m) => m.by === 50), "かえる");
  let m = hit(s, 9999);
  assert.equal(m.monsters[0].species, i.forms?.[0]);
  assert.equal(m.monsters[0].hp, Math.ceil(monsterStats(m.monsters[0]).hp * AWAKEN_AT), "半分で羽化");
  assert.ok(!m.monsters[0].locked, "形態が変わるボスは止まらない");
  m = hit(m, 9999);
  assert.equal(m.monsters[0].species, i.forms?.[1]);
  assert.equal(sightLimit(m), info("mayuqueen").sight, "女王の鱗粉");
  assert.equal(sightLimit(s), undefined, "繭のうちは狭まらない");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(m))), "保存できる");
});

test("暗闇: 見えるのは 2 マス（灯った燭台ごとに +1）。ふだんはダメージが小さく、燭台を全部灯すとひるんで大きく通り、関門が解ける。ひるみが終わると全部消える", () => {
  const i = info("sumikui");
  let s = arena("sumikui", { x: 9, y: 3 }, { x: 3, y: 2 });
  assert.equal(s.candles.length, 4);
  assert.equal(sightLimit(s), i.sight);
  const max = monsterStats(s.monsters[0]).hp;
  assert.equal(hit(s, 40).monsters[0].hp, max - Math.floor(40 * (i.dimRate ?? 1)), "暗いうちはダメージが小さい");
  s.monsters[0].locked = true;
  s.candles = s.candles.map((c, k) => ({ ...c, lit: k > 0 }));
  assert.equal(sightLimit(s), (i.sight ?? 0) + 3);
  s = reduce(s, { type: "move", dir: "w" }); // (2, 2) は 1 つ目の燭台
  assert.ok(s.candles.every((c) => c.lit));
  assert.match(log(s), /ひるんでいる/);
  assert.ok(!s.monsters[0].locked, "関門が解ける");
  assert.equal(hit(s, 10).monsters[0].hp, s.monsters[0].hp - Math.floor(10 * (i.exposedRate ?? 1)), "ひるんでいる間は大きく通る");
  for (let t = 0; t < (i.flinch ?? 0) + 3 && s.candles.some((c) => c.lit); t++) s = heal(reduce({ ...s, player: { ...s.player, x: 3, y: 3 } }, { type: "wait" }));
  assert.ok(s.candles.every((c) => !c.lit), "煤の息で全部消える");
  assert.match(log(s), /煤の息/);
});

test("同じシードなら同じ戦いになる（4 体とも）", () => {
  for (const id of BOSS_CHOICES) {
    const run = () => {
      let s = createGame(7, { startFloor: FLOORS.last, boss: id, nearBoss: true, startLevel: 9 });
      for (let t = 0; t < 40 && s.status === "playing"; t++) s = reduce(s, { type: "wait" });
      return JSON.stringify(s);
    };
    assert.equal(run(), run(), id);
  }
});

test("詰まらない: 部屋の外でもボスの隣に来たら出会う。舞い上がるボスは部屋の中ほどへ移る。ボスが乗った燭台は隣で灯る", () => {
  const out = fromAscii(["##############", "#............#", "#............#", "######.#######", "######@#######"], { rooms: [{ x: 1, y: 1, w: 12, h: 2 }] });
  const boss = createBoss({ id: 50, species: "ooguro", x: 6, y: 3 });
  boss.skills = [];
  out.monsters = [boss];
  out.bossRoom = { x: 1, y: 1, w: 12, h: 2 };
  out.player = { ...out.player, hp: 999 };
  assert.ok(!out.bossMet);
  assert.ok(reduce(out, { type: "wait" }).bossMet, "隣に来たら出会う");
  let g = arena("nagihara", { x: 1, y: 1 }, { x: 5, y: 5 });
  g = hit(g, 9999);
  assert.ok(g.monsters[0].aloft);
  assert.ok(g.monsters[0].x > 1 && g.monsters[0].y > 1, "入口や隅をふさがない");
  let d = arena("sumikui", { x: 2, y: 2 }, { x: 3, y: 3 }); // (2, 2) の燭台の上にボス
  d.monsters[0].sleep = 99;
  d = reduce(d, { type: "wait" });
  assert.ok(d.candles.find((c) => c.x === 2 && c.y === 2)?.lit, "隣で灯る");
});

test("第二形態: どの大ボスも HP が半分になると 1 回だけ進化し、名前・絵・能力・曲・オーラが変わる。台詞と演出が出て、保存もできる", () => {
  for (const id of BOSS_CHOICES) {
    let s = arena(id, { x: 9, y: 3 }, { x: 2, y: 3 });
    const boss = s.monsters[0];
    const max = monsterStats(boss).hp;
    boss.hp = Math.ceil(max * AWAKEN_AT) + 1;
    boss.gate = id === "mayunonushi" ? 0 : 1;
    boss.armor = 0;
    boss.exposed = id === "sumikui" ? s.turn + 5 : undefined;
    boss.omen = { cells: [{ x: 2, y: 3 }], turn: s.turn };
    const before = s;
    s = hit(s, 30);
    const m = s.monsters[0];
    const second = formsOf(id)[1];
    assert.equal(m.species, second, id);
    assert.equal(m.hp, Math.ceil(monsterStats(m).hp * AWAKEN_AT));
    assert.equal(m.omen, undefined, "予告は消える");
    assert.equal(m.exposed, boss.exposed, "ひるみは残る");
    assert.ok(log(s).includes(info(second).line) && info(second).line !== "", "台詞");
    assert.ok(s.events.some((e) => e.kind === "phase" && e.evolve === info(second).element && e.evolve !== undefined));
    assert.ok(soundCues(before, s, { type: "wait" }, 1).some((c) => c.name === "evolve"), "音");
    assert.notEqual(speciesById(second).name, speciesById(id).name);
    assert.notEqual(info(second).song, info(id).song);
    assert.ok(BOSS_SONGS[info(second).song]);
    assert.notDeepEqual(MONSTER_SPRITES[second].frames, MONSTER_SPRITES[id].frames);
    assert.ok(FORM_AURA[second] && DEX_DESC[second], "オーラの色と図鑑の説明");
    assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))), "保存できる");
    const again = hit(s, 1);
    assert.equal(again.monsters[0].species, second, "もう進化しない");
    assert.ok(again.monsters[0].hp < m.hp, "進化のあとも削れる");
  }
});

test("ノクスミ: 灯しきったターンに関門へ来たら守りは固まらない。ひるみの途中なら灯りが消えて固まり、灯し直せば解ける（GD 132 章）", () => {
  const make = () => {
    const s = arena("sumikui", { x: 9, y: 3 }, { x: 3, y: 2 });
    s.bossMet = true;
    s.candles = s.candles.map((c) => ({ ...c, lit: true }));
    flinchBoss(s, s.monsters[0]);
    return s;
  };
  const toGate = (/** @type {GameState} */ s) => damageEnemy(s, createRng(1), s.monsters[0], Math.ceil(monsterStats(s.monsters[0]).hp * 0.5 / 1.5), s.player);

  const now = make();
  toGate(now);
  assert.deepEqual([now.monsters[0].locked, now.monsters[0].gate], [undefined, 1]);
  assert.ok(now.monsters[0].exposed !== undefined && now.candles.every((c) => c.lit), "ひるみは続く");

  const later = make();
  later.turn += 2;
  toGate(later);
  const boss = later.monsters[0];
  assert.deepEqual([boss.locked, boss.exposed, boss.sleep], [true, undefined, 0]);
  assert.ok(later.candles.every((c) => !c.lit), "すぐ灯し直せる");
  assert.match(bossHint(later, boss)?.text ?? "", /0\/4/);
  later.candles = later.candles.map((c, i) => ({ ...c, lit: i > 0 }));
  Object.assign(later.player, { x: later.candles[0].x, y: later.candles[0].y });
  lightCandles(later);
  assert.deepEqual([boss.locked, boss.gate], [undefined, 1]);
});
