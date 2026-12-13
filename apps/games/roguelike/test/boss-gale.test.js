// 風のボスの柱と突風、仲間の手伝い（GD 105 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { delta, step } from "@kit/grid";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { damageEnemy } from "../src/core/actions.js";
import { helpStep } from "../src/core/ally-gimmick.js";
import { distance } from "../src/core/body.js";
import { isWalkable, tileAt } from "../src/core/map.js";
import { galeShelter, pillarsOf, shelterCells } from "../src/core/pillars.js";
import { isSavedGame } from "../src/core/save.js";
import { bossBar } from "../src/ui/foe-hp.js";
import { ALLY_HELP, GALE, bossInfo } from "../src/data/bosses.js";
import { TILE } from "../src/data/dungeon.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

const HP = 9999;
const inCells = (/** @type {readonly Point[]} */ cells, /** @type {Point} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);

/** 大部屋で、ボス 1 体と n 体の仲間だけの戦い @param {string} id @param {number} [n] @param {number} [seed] */
function fight(id, n = 0, seed = 5) {
  const s = createGame(seed, { startFloor: FLOORS.last, boss: id, nearBoss: true, startLevel: 18 });
  const boss = /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => speciesById(m.species).boss));
  const r = /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);
  const ally = fromAscii(["#####", "#@M.#", "#####"]).allies[0];
  return /** @type {GameState} */ ({
    ...s, bossMet: true, monsters: [{ ...boss, skills: [] }], player: { ...s.player, x: r.x + 1, y: r.y + 5, hp: HP },
    allies: Array.from({ length: n }, (_, i) => ({ ...ally, id: 200 + i, x: r.x + 1 + i, y: r.y + 6, hp: HP, level: 20 })),
  });
}
/** 関門まで削って舞い上がらせる @param {GameState} s */
function rise(s) {
  const d = structuredClone(s);
  damageEnemy(d, createRng(1), d.monsters[0], 99999, d.player);
  return reduce(d, { type: "wait" });
}
/** 次に突風が吹くまで待つ。place があれば、吹く直前に主人公をそこへ置く @param {GameState} s @param {(s: GameState) => Point} [place] */
function untilStorm(s, place) {
  for (;;) {
    const wind = s.monsters[0].wind;
    const blows = wind?.at !== undefined && s.turn >= wind.at;
    if (blows && place) s = { ...s, player: { ...s.player, ...place(s) } };
    const before = s;
    s = reduce(s, { type: "wait" });
    if (blows) return { before, s };
    s = { ...s, player: { ...s.player, hp: HP } };
  }
}
const shade = (/** @type {GameState} */ s) => /** @type {Point[]} */ (galeShelter(s)).find((c) => !s.allies.some((a) => a.x === c.x && a.y === c.y)) ?? { x: 0, y: 0 };

test("関門で舞い上がると柱が 4 本立ち（通れない・前の地図は変わらない）、どの向きの風でも陰がある。保存できる", () => {
  for (const id of ["nagihara"]) for (let seed = 1; seed <= 10; seed++) {
    const start = fight(id, 3, seed);
    const tiles = start.map.tiles.slice();
    const s = rise(start);
    assert.ok(s.monsters[0].aloft && s.monsters[0].locked);
    assert.equal(pillarsOf(s).length, 4);
    assert.ok(pillarsOf(s).every((p) => tileAt(s.map, p) === TILE.block));
    assert.deepEqual(start.map.tiles, tiles, "前の state は変わらない");
    for (const dir of /** @type {const} */ (["n", "e", "s", "w"])) assert.equal(shelterCells(s, dir).length, 4 * GALE.shade, dir);
    assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  }
});

test("陰にいれば打たれず流されない。3 回しのぐと降りて動けなくなり、柱が消えて攻撃が通る。次の風は直角の向き", () => {
  let s = rise(fight("nagihara"));
  assert.match(bossBar(s)?.name ?? "", /柱の陰.*0\/3/);
  /** @type {import("@kit/grid").Dir | null} */
  let last = null;
  for (let n = 1; n <= GALE.holds; n++) {
    const dir = /** @type {import("@kit/grid").Dir} */ (s.monsters[0].wind?.dir);
    if (last) { const a = delta(last); const b = delta(dir); assert.equal(Math.abs(a.x * b.x + a.y * b.y), 0); }
    last = dir;
    const r = untilStorm(s, shade);
    s = r.s;
    assert.equal(s.player.hp, HP, "打たれない");
    assert.deepEqual([s.player.x, s.player.y], [r.before.player.x, r.before.player.y], "流されない");
    if (n < GALE.holds) assert.equal(s.monsters[0].held, n);
  }
  const boss = s.monsters[0];
  assert.ok(!boss.aloft && !boss.locked && boss.held === undefined && boss.wind === undefined);
  assert.equal(boss.sleep, bossInfo("nagihara")?.stun);
  assert.equal(pillarsOf(s).length, 0);
  assert.ok(!s.map.tiles.includes(TILE.block) || s.map.tiles.filter((t) => t === TILE.block).length === fight("nagihara").map.tiles.filter((t) => t === TILE.block).length, "床に戻る");
});

test("陰の外では打たれて流され、数えない。部屋の外は打たれないが、数えない", () => {
  const s = rise(fight("nagihara"));
  const room = /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);
  const open = untilStorm(s, (g) => {
    const dir = /** @type {import("@kit/grid").Dir} */ (g.monsters[0].wind?.dir);
    for (let y = room.y + 2; y < room.y + room.h - 2; y++) for (let x = room.x + 2; x < room.x + room.w - 2; x++) {
      const p = { x, y };
      if (isWalkable(g.map, p) && !inCells(galeShelter(g) ?? [], p) && isWalkable(g.map, step(p, dir)) && distance(g.monsters[0], p) > 2) return p;
    }
    throw new Error("開けた所がない");
  });
  assert.ok(open.s.player.hp < HP);
  assert.notDeepEqual([open.s.player.x, open.s.player.y], [open.before.player.x, open.before.player.y]);
  assert.equal(open.s.monsters[0].held, undefined);
  const start = createGame(5, { startFloor: FLOORS.last, boss: "nagihara" }).player;
  const out = untilStorm(s, () => ({ x: start.x, y: start.y }));
  assert.equal(out.s.player.hp, HP);
  assert.equal(out.s.monsters[0].held, undefined);
});

test("仲間は突風の前に柱の陰へ入る。主人公が踏み込めば入れ替わる。「ついてきて」の仲間は隠れない", () => {
  let hidden = 0;
  let total = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const { before } = untilStorm(rise(fight("nagihara", 3, seed)), shade);
    const cells = galeShelter(before) ?? [];
    for (const a of before.allies) { total += 1; if (inCells(cells, a)) hidden += 1; }
  }
  assert.equal(hidden, total, `${hidden}/${total}`);
  const s = rise(fight("nagihara", 1));
  assert.equal(helpStep(s, { ...s.allies[0], tactic: "follow" }), null);
  const cell = shade(s);
  assert.equal(helpStep({ ...s, allies: [{ ...s.allies[0], ...cell }] }, { ...s.allies[0], ...cell }), "hold");
});

test("突進: 仲間は予告の列からどき、外にいる仲間は入らない", () => {
  const s = fight("ooguro", 1);
  const a = s.allies[0];
  const cells = [{ x: a.x - 1, y: a.y }, { x: a.x, y: a.y }, { x: a.x + 1, y: a.y }];
  const charging = { ...s, player: { ...s.player, y: a.y + 3 }, monsters: [{ ...s.monsters[0], omen: { cells, turn: s.turn } }] };
  const to = helpStep(charging, a);
  assert.ok(to && to !== "hold" && !inCells(cells, to) && distance(to, a) === 1);
  assert.equal(helpStep(charging, { ...a, y: a.y + 1 }), "hold");
});

test("燭台: 守りが固い間だけ、近い仲間 1 体が灯しに行く。遠い燭台と、主人公のほうが近い燭台には行かない。卵は隣なら踏む", () => {
  const s = fight("sumikui", 2);
  const c = s.candles[0];
  const far = { x: c.x, y: c.y + 3 };
  const near = (/** @type {number} */ d) => ({ ...s, player: { ...s.player, ...far }, monsters: [{ ...s.monsters[0], locked: true }], allies: [{ ...s.allies[0], x: c.x + d, y: c.y }, { ...s.allies[1], x: c.x + d + 1, y: c.y }] });
  const g = near(2);
  const to = helpStep(g, g.allies[0]);
  assert.ok(to && to !== "hold" && distance(to, c) === 1);
  assert.equal(helpStep(g, g.allies[1]), null, "1 体だけ");
  assert.equal(helpStep({ ...g, monsters: s.monsters }, g.allies[0]), null, "固まっていない間は戦う");
  assert.ok(ALLY_HELP.candleRange < 4);
  const away = near(4);
  assert.equal(helpStep(away, away.allies[0]), null, "遠い");
  const mine = { ...g, player: { ...g.player, x: c.x, y: c.y - 1 } };
  assert.equal(helpStep(mine, mine.allies[0]), null, "主人公に任せる");
  const e = fight("mayunonushi", 1);
  const a = e.allies[0];
  const egg = { kind: /** @type {const} */ ("egg"), x: a.x + 1, y: a.y, t: 5 };
  assert.deepEqual(helpStep({ ...e, marks: [egg] }, a), { x: egg.x, y: egg.y });
});
