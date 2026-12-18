// P51 で足した中ボス 4 体と大ボス（GD 167 章）の戦い方。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { damageEnemy } from "../src/core/actions.js";
import { helpStep } from "../src/core/ally-gimmick.js";
import { covers, distance } from "../src/core/body.js";
import { setupBossRoom } from "../src/core/boss-ai.js";
import { tideTurn } from "../src/core/boss-tide.js";
import { partyDamage } from "../src/core/gear-effects.js";
import { setupMidBoss } from "../src/core/midboss-guard.js";
import { toughRate } from "../src/core/midboss-styles2.js";
import { createBoss, createMidBoss } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { bossInfo } from "../src/data/bosses.js";
import { uniqueMidBoss } from "../src/data/midbosses.js";
import { skillById } from "../src/data/skills.js";
import { cellNames } from "../src/ui/cell-names.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */
/** @typedef {import("@kit/grid").Point} Point */

const room = (/** @type {number} */ w, /** @type {number} */ h) => ["#".repeat(w + 2), ...Array.from({ length: h }, (_, y) => `#${y === 0 ? "@" : "."}${".".repeat(w - 1)}#`), "#".repeat(w + 2)];
const heal = (/** @type {GameState} */ s) => ({ ...s, player: { ...s.player, hp: 999 } });
const wait = (/** @type {GameState} */ s) => reduce(heal(s), { type: "wait" });
const has = (/** @type {readonly Point[]} */ cells, /** @type {Point} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);
const log = (/** @type {GameState} */ s) => s.log.join("\n");

/**
 * 11×7 の部屋に中ボスと主人公を置く（スキルは使わせない）。
 * @param {string} species @param {Point} at @param {Point} player
 * @returns {GameState}
 */
function duel(species, at, player) {
  const s = fromAscii(room(11, 7), { rooms: [{ x: 1, y: 1, w: 11, h: 7 }] });
  const m = createMidBoss(createRng(3), { id: 50, species, floor: 3, ...at });
  Object.assign(m, { skills: [], alert: 0 });
  s.monsters = [m];
  s.nextId = 60;
  Object.assign(s.player, player, { level: 12, hp: 999 });
  setupMidBoss(s, m);
  return s;
}

test("太鼓: 隣の輪を打ち、その次は外の輪を打つ。拍子に合わせて出入りすれば 1 度も当たらない", () => {
  let s = wait(duel("haratsuzumi", { x: 6, y: 3 }, { x: 5, y: 3 }));
  const near = s.monsters[0].omen;
  assert.ok(near && near.cells.every((c) => distance(c, s.monsters[0]) === 1) && has(near.cells, s.player));
  s = reduce(heal(s), { type: "move", dir: "w" });
  assert.equal(s.player.hp, 999, "外へ出れば当たらない");
  const far = s.monsters[0].omen;
  assert.ok(far && far.cells.every((c) => distance(c, s.monsters[0]) >= 2) && has(far.cells, s.player), "次は外の輪");
  assert.equal(reduce(heal(s), { type: "move", dir: "e" }).player.hp, 999, "ふところは安全");
  assert.ok(wait(s).player.hp < 999, "外に残ると当たる");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
});

test("投げ鎌: 同じ線を行きと帰りの 2 回打つ。戻るまでは受けるダメージが増える", () => {
  const u = uniqueMidBoss("kakashigama");
  let s = wait(duel("kakashigama", { x: 8, y: 3 }, { x: 4, y: 3 }));
  const line = s.monsters[0].omen?.cells ?? [];
  assert.ok(has(line, s.player) && !line.some((c) => covers(s.monsters[0], c)));
  assert.equal(toughRate(s.monsters[0]), 1, "投げる前はふつう");
  s = wait(s);
  assert.ok(s.player.hp < 999);
  assert.deepEqual(s.monsters[0].omen?.cells, line, "同じ線を戻る");
  assert.equal(toughRate(s.monsters[0]), u?.openRate);
  s = wait(s);
  assert.ok(s.player.hp < 999, "帰りも当たる");
  assert.equal(s.monsters[0].omen, undefined);
  assert.equal(toughRate(s.monsters[0]), 1);
});

test("面: interval ターンごとに付けかえ、怒りは通常の攻撃、笑いは技が通りにくい。名前でも分かる", () => {
  const u = /** @type {NonNullable<ReturnType<typeof uniqueMidBoss>>} */ (uniqueMidBoss("omotegae"));
  let s = wait(duel("omotegae", { x: 9, y: 5 }, { x: 1, y: 1 }));
  /** @type {(string | undefined)[]} */
  const masks = [];
  for (let i = 0; i < u.interval * 2; i++) { masks.push(s.monsters[0].mask); s = wait(s); }
  assert.deepEqual(masks, [...Array(u.interval).fill("anger"), ...Array(u.interval).fill("smile")]);
  const damage = (/** @type {"anger" | "smile"} */ mask, /** @type {import("../src/data/skills.js").Skill} */ skill) => { const d = structuredClone(s); d.monsters[0].mask = mask; return partyDamage(d, createRng(1), d.player, d.monsters[0], 100, skill); };
  const skill = skillById("rockbreak");
  const plain = /** @type {any} */ (undefined);
  assert.ok(damage("anger", plain) < damage("smile", plain) * 0.5);
  assert.ok(damage("smile", skill) < damage("anger", skill) * 0.5);
  s.monsters[0].mask = "anger";
  assert.match(cellNames(s, s.monsters[0]).join(), /怒りの面/);
});

test("入れ替わり: 主人公と場所を入れ替え、2 歩で逃げられる猶予のあとに打つ。足止め中は入れ替わらない", () => {
  let s = wait(duel("irekawari", { x: 6, y: 3 }, { x: 3, y: 4 }));
  const cells = s.monsters[0].omen?.cells ?? [];
  assert.ok(cells.length > 0 && !has(cells, s.player), "はじめは外");
  const bound = structuredClone(s);
  bound.player.ail.bind = 3;
  assert.equal(wait(bound).monsters[0].omen, undefined);
  s = wait(s);
  assert.ok(has(cells, s.player), "仕掛けの真ん中に立たされる");
  assert.ok(!covers(s.monsters[0], s.player));
  assert.match(log(s), /入れ替わった/);
  let stay = wait(s);
  assert.equal(stay.player.hp, 999, "1 ターンの猶予");
  stay = wait(stay);
  assert.ok(stay.player.hp < 999, "残っていると当たる");
});

/**
 * 15×11 の部屋に潮のボスを置く。
 * @param {Point} at @param {Point} player
 * @returns {GameState}
 */
function sea(at, player) {
  const hall = { x: 1, y: 1, w: 15, h: 11 };
  const s = fromAscii(room(15, 11), { rooms: [hall] });
  const m = createBoss({ id: 50, species: "mergoa", ...at });
  m.skills = [];
  s.monsters = [m];
  s.nextId = 60;
  Object.assign(s, { bossRoom: hall, bossMet: true });
  Object.assign(s.player, player, { level: 20, hp: 999 });
  setupBossRoom(s, hall, m);
  return s;
}

test("大波: 主人公を通る帯を lead ターン前に知らせ、歩いて出られる。残っていると流される", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("mergoa"));
  for (let seed = 1; seed <= 20; seed++) {
    const s = sea({ x: 12, y: 3 }, { x: 5, y: 6 });
    const m = s.monsters[0];
    const rng = createRng(seed);
    tideTurn(s, rng, m, info);
    const omen = m.omen;
    assert.ok(omen && has(omen.cells, s.player) && omen.at === s.turn + (info.lead ?? 0));
    const out = omen.cells.length;
    assert.ok(out === 5 * 15 || out === 5 * 11, `幅 5 の帯（${out}）`);
    s.turn = (omen.at ?? 0) - 1;
    tideTurn(s, rng, m, info);
    assert.equal(s.player.hp, 999, "まだ来ない");
    s.turn += 1;
    tideTurn(s, rng, m, info);
    assert.ok(s.player.hp < 999);
  }
});

test("満ち潮: 関門で固まると部屋が沈む。間に合う島が必ず残り、holds 回しのぐと解けて動けなくなる", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("mergoa"));
  for (let seed = 1; seed <= 20; seed++) {
    const s = sea({ x: 11, y: 5 }, { x: 2 + (seed % 7), y: 1 + (seed % 10) });
    const rng = createRng(seed);
    const m = s.monsters[0];
    m.omen = { cells: [], turn: 0, at: 1 };
    damageEnemy(s, rng, m, 99999, s.player);
    assert.ok(m.locked && !m.omen, "大波はやめる");
    for (let n = 1; n <= (info.holds ?? 0); n++) {
      tideTurn(s, rng, m, info);
      const cells = m.omen?.cells ?? [];
      const safe = [];
      for (let y = 1; y <= 11; y++) for (let x = 1; x <= 15; x++) if (!has(cells, { x, y }) && !covers(m, { x, y })) safe.push({ x, y });
      const spot = safe.sort((a, b) => distance(a, s.player) - distance(b, s.player))[0];
      assert.ok(spot && distance(spot, s.player) <= (info.floodLead ?? 0), "間に合う島");
      Object.assign(s.player, spot);
      s.turn = m.omen?.at ?? 0;
      tideTurn(s, rng, m, info);
      assert.equal(s.player.hp, 999, "島では無傷");
    }
    assert.ok(!m.locked && m.sleep === info.stun, "解けて動けない");
  }
  const s = sea({ x: 11, y: 5 }, { x: 4, y: 6 });
  damageEnemy(s, createRng(1), s.monsters[0], 99999, s.player);
  tideTurn(s, createRng(1), s.monsters[0], info);
  const red = /** @type {Point} */ (s.monsters[0].omen?.cells.find((c) => !covers(s.monsters[0], c)));
  Object.assign(s.player, red);
  s.turn = s.monsters[0].omen?.at ?? 0;
  tideTurn(s, createRng(1), s.monsters[0], info);
  assert.ok(s.player.hp < 999 && s.monsters[0].locked && !s.monsters[0].held, "沈むと数えない");
});

test("打つターンを逃した予告（部屋の外へ出ていたなど）は、戻ったとたんに打たず、知らせ直す", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("mergoa"));
  for (const locked of [true, false]) {
    const s = sea({ x: 11, y: 5 }, { x: 4, y: 6 });
    const m = s.monsters[0];
    Object.assign(m, { locked, omen: { cells: [{ x: 4, y: 6 }], turn: 1, at: 6 } });
    s.turn = 20;
    tideTurn(s, createRng(1), m, info);
    assert.equal(s.player.hp, 999);
    assert.ok((m.omen?.at ?? 0) > s.turn, "知らせ直す");
  }
});

test("仲間は、知らせのある大波から歩いて出る", () => {
  const rows = room(15, 11);
  rows[6] = `#....M${".".repeat(10)}#`;
  const s = fromAscii(rows);
  const m = createBoss({ id: 50, species: "mergoa", x: 12, y: 2 });
  s.monsters = [m];
  m.omen = { cells: Array.from({ length: 45 }, (_, i) => ({ x: 1 + (i % 15), y: 5 + Math.floor(i / 15) })), turn: s.turn, at: s.turn + 3 };
  const next = helpStep(s, s.allies[0]);
  assert.ok(next && next !== "hold" && next.y !== 6, JSON.stringify(next));
});
