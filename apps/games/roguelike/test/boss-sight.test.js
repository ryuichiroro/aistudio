// 大ボス・中ボスから離れたら、案内の大きな文字とログを止める（GD 255 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { setupMidBoss } from "../src/core/midboss-guard.js";
import { createMidBoss } from "../src/core/monster.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { bossInView } from "../src/core/vision.js";
import { BOSS_HINT } from "../src/data/bosses.js";
import { MIDBOSS_TEXT, uniqueMidBoss } from "../src/data/midbosses.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { createFx } from "../src/ui/fx.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

const INTERVAL = uniqueMidBoss("omotegae")?.interval ?? 0;
const MASK_LOG = Object.values(MIDBOSS_TEXT.mask);
const heal = (/** @type {GameState} */ s) => ({ ...s, player: { ...s.player, hp: 999 } });
const boss = (/** @type {GameState} */ s) => s.monsters.find((m) => m.species === "omotegae");
const seen = (/** @type {GameState} */ s) => { const m = boss(s); return m !== undefined && bossInView(s, m); };
const hints = (/** @type {GameState} */ s) => s.events.flatMap((e) => (e.kind === "hint" ? [e.text] : []));

/** 左の部屋に面のボス、右へ長い通路。主人公は部屋の右寄りに立つ @returns {GameState} */
function hall() {
  const wall = "#".repeat(34);
  const row = `#${".".repeat(11)}${"#".repeat(22)}`;
  const s = fromAscii([wall, row, row, `#........@..${".".repeat(21)}#`, row, row, wall], { rooms: [{ x: 1, y: 1, w: 11, h: 5 }] });
  const m = createMidBoss(createRng(3), { id: 50, species: "omotegae", floor: 3, x: 3, y: 2 });
  Object.assign(m, { skills: [], alert: 0 });
  s.monsters = [m];
  s.nextId = 60;
  Object.assign(s.player, { level: 12, hp: 999 });
  setupMidBoss(s, m);
  return s;
}

/** 操作を順に行い、ターンごとの state を返す @param {GameState} s @param {Action[]} actions */
function run(s, actions) {
  return actions.map((a) => {
    const next = reduce(heal(s), a);
    assert.equal(next.turn, s.turn + 1, "1 ターン進む");
    return (s = next);
  });
}
const wait = (/** @type {number} */ n) => /** @type {Action[]} */ (Array(n).fill({ type: "wait" }));
const walk = (/** @type {"e" | "w"} */ dir, /** @type {number} */ n) => /** @type {Action[]} */ (Array(n).fill({ type: "move", dir }));
const AWAY = 18;
/** 出入りの一通り: 見て、離れて、面が 4 回以上替わるまで待ち、戻って待つ */
const TRIP = [...wait(3), ...walk("e", AWAY), ...wait(INTERVAL * 4), ...walk("w", AWAY), ...wait(INTERVAL * 2)];
/** 通しの state（倍速なしの演出つき）。文字は各ターンの直後に見る @param {GameState} first @param {GameState[]} states */
function banners(first, states) {
  const fx = createFx({ reduced: () => false });
  let prev = first;
  return states.map((s, i) => {
    fx.play(s, i * 100, 1, prev);
    prev = s;
    return fx.frame(i * 100 + 1).banner?.text ?? null;
  });
}

test("見えている間は、面が替わるたびに案内とログが 1 回ずつ出る", () => {
  const states = run(hall(), wait(INTERVAL * 3));
  assert.deepEqual(states.flatMap((s, i) => (hints(s).length > 0 ? [i] : [])), [0, INTERVAL, INTERVAL * 2]);
  assert.deepEqual(states.flatMap(hints), [MIDBOSS_TEXT.maskHint.anger, MIDBOSS_TEXT.maskHint.smile, MIDBOSS_TEXT.maskHint.anger]);
  assert.equal(states.at(-1)?.log.filter((l) => MASK_LOG.some((t) => l.endsWith(t))).length, 3);
});

test("見えない間は、面が替わっても案内もログも出ず、文字も残らない。また見えたら今の面を 1 回だけ出す", () => {
  const first = hall();
  const states = run(first, TRIP);
  const shown = banners(first, states);
  const gone = states.findIndex((s) => !seen(s));
  const back = states.findIndex((s, i) => i > gone && seen(s));
  assert.ok(gone > 0 && back > gone);
  assert.ok(shown[gone - 1], "離れるまでは文字が出ている");
  const away = states.slice(gone, back);
  assert.ok(away.every((s) => !seen(s)));
  assert.ok(new Set(away.map((s) => boss(s)?.mask)).size === 2, "面は替わり続ける");
  assert.deepEqual(away.flatMap(hints), []);
  assert.deepEqual(shown.slice(gone, back).filter(Boolean), []);
  assert.deepEqual(away.at(-1)?.log, states[gone - 1].log, "ログも増えない");
  const mask = /** @type {"anger" | "smile"} */ (boss(states[back])?.mask);
  assert.deepEqual(hints(states[back]), [MIDBOSS_TEXT.maskHint[mask]]);
  assert.equal(shown[back], MIDBOSS_TEXT.maskHint[mask]);
  const rest = states.slice(back + 1);
  rest.forEach((s, i) => assert.equal(hints(s).length, boss(s)?.mask === boss(states[back + i])?.mask ? 0 : 1, "見えたままなら、次に替わるまで出ない"));
  assert.ok(rest.some((s) => hints(s).length === 1));
});

test("知らせを止めても、面の順番・ボスの動き・乱数は変わらない（直す前のコードで取った値）", () => {
  const states = run(hall(), TRIP);
  const trace = states.map((s) => { const m = boss(s); return `${m?.mask?.[0]}${m?.x},${m?.y}:${m?.charge}:${s.rngState}`; });
  let hash = 0;
  for (const c of trace.join("|")) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  assert.equal(hash, 1011800355);
});

test("順番待ちの文字も捨てる。ボスを倒した・階を移った・冒険が終わったあとに残らない", () => {
  const s = run(hall(), wait(1))[0];
  /** @type {[string, Partial<GameState>][]} */
  const ends = [["倒した", { monsters: [] }], ["階を移った", { floor: s.floor + 1 }], ["終わった", { status: "dead" }], ["離れた", { player: { ...s.player, x: 30 } }]];
  for (const [name, change] of ends) {
    const fx = createFx({ reduced: () => false });
    fx.play(s, 0, 1);
    assert.ok(fx.frame(10).banner, name);
    fx.play({ ...s, events: [], ...change }, 20, 1, s);
    for (const t of [20, 500, 2000]) assert.equal(fx.frame(t).banner, null, name);
  }
  const fx = createFx({ reduced: () => false });
  fx.play(s, 0, 1);
  fx.play({ ...s, events: [] }, 20, 1, s);
  assert.ok(fx.frame(30).banner, "見えている間は残る");
});

test("大ボスのヒントも、見えない間は出ず、また見えたら 1 回出る。部屋の暗さで隠れていても出る", () => {
  const start = createGame(5, { startFloor: FLOORS.last, boss: "sumikui", nearBoss: true, startLevel: 18 });
  const m = start.monsters.find((x) => speciesById(x.species).boss);
  const { bossRoom } = start;
  assert.ok(m && bossRoom);
  const at = (/** @type {GameState} */ s, /** @type {{ x: number, y: number }} */ p) => ({ ...s, player: { ...s.player, hp: 999, x: p.x, y: p.y } });
  const inside = { x: bossRoom.x, y: bossRoom.y };
  const base = at({ ...start, bossMet: true, monsters: [{ ...m, sleep: 999 }] }, inside);
  /** @param {GameState} s @param {number} n */
  const turns = (s, n) => run(s, wait(n));
  const near = turns(base, BOSS_HINT.first);
  assert.equal(near.flatMap(hints).length, 1);
  const outside = { x: start.player.x, y: start.player.y };
  const far = at(/** @type {GameState} */ (near.at(-1)), outside);
  assert.equal(bossInView(far, far.monsters[0]), false);
  const away = turns(far, BOSS_HINT.every * 2);
  assert.deepEqual(away.flatMap(hints), []);
  // 入口から 1 歩ずつ入る
  const dir = /** @type {const} */ (["n", "e", "s", "w"]).find((d) => { const n = reduce(far, { type: "move", dir: d }); return n !== far && bossInView(n, n.monsters[0]); });
  assert.ok(dir, "1 歩で見える所にいる");
  const last = /** @type {GameState} */ (away.at(-1));
  const back = reduce(heal(last), { type: "move", dir });
  assert.equal(hints(back).length, 1);
  assert.deepEqual(turns(back, BOSS_HINT.every - 1).flatMap(hints), []);
});
