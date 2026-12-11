import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createBoss, monsterStats } from "../src/core/monster.js";
import { monsterPower } from "../src/core/effective.js";
import { pickBoss, setupBossRoom } from "../src/core/boss-ai.js";
import { isSavedGame } from "../src/core/save.js";
import { BOSS_CHOICES, bossInfo } from "../src/data/bosses.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROWS = ["##############", "#............#", "#............#", "#............#", "#............#", "#............#", "##############"];
const ROOM = { x: 1, y: 1, w: 12, h: 5 };

/**
 * ボス部屋に入ったあとの state（ボスのスキルは外して、戦い方だけを見る）。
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

test("大ボスは 4 体。冒険ごとにゲームの乱数で選ぶ（同じシードなら同じ）。開発用の指定も効く", () => {
  assert.equal(BOSS_CHOICES.length, 4);
  for (const id of BOSS_CHOICES) assert.ok(speciesById(id).boss && bossInfo(id), id);
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const a = pickBoss(createRng(seed));
    assert.equal(pickBoss(createRng(seed)), a);
    seen.add(a);
  }
  assert.equal(seen.size, 4, "どれも選ばれる");
  const boss = (/** @type {GameState} */ g) => g.monsters.find((m) => speciesById(m.species).boss)?.species;
  assert.equal(boss(createGame(5, { startFloor: FLOORS.last })), boss(createGame(5, { startFloor: FLOORS.last })));
  for (const id of BOSS_CHOICES) assert.equal(boss(createGame(5, { startFloor: FLOORS.last, boss: id })), id);
});

test("予告: 予告したターンは撃たず、次のターンに予告したマスだけへ撃ち、予告は消える", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("nagihara"));
  let s = arena("nagihara", { x: 9, y: 3 }, { x: 6, y: 3 });
  s = reduce(s, { type: "wait" });
  const omen = s.monsters[0].omen;
  assert.ok(omen, "予告した");
  assert.ok(omen.cells.some((c) => c.x === 6 && c.y === 3), "足元を中心に");
  assert.ok(omen.cells.every((c) => Math.abs(c.x - 6) + Math.abs(c.y - 3) <= (info.radius ?? 0)));
  assert.ok(s.events.some((e) => e.kind === "omen"));
  assert.equal(s.player.hp, 999, "予告したターンは撃たない");
  // とどまる → 当たる
  const stay = reduce(s, { type: "wait" });
  assert.ok(stay.player.hp < 999, "予告したマスにいたら当たる");
  assert.ok(stay.events.some((e) => e.kind === "blast"));
  assert.equal(stay.monsters[0].omen, undefined, "撃ったら予告は消える");
  // 斜めに逃げる → 当たらない
  const away = reduce(s, { type: "move", dir: "nw" });
  assert.ok(!(away.monsters[0].omen?.cells ?? omen.cells).some((c) => c.x === away.player.x && c.y === away.player.y));
  assert.equal(away.player.hp, 999, "予告の外へ出たら当たらない");
  assert.ok(away.events.some((e) => e.kind === "blast"));
  // 撃ったあとはしばらく予告しない
  const next = reduce(stay, { type: "wait" });
  assert.equal(next.monsters[0].omen, undefined);
});

test("形態変化: HP が at 以下で 1 回だけ姿が変わる（HP は変わった姿の最大 × hpRate）", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("mayunonushi"));
  let s = arena("mayunonushi", { x: 9, y: 3 }, { x: 2, y: 3 });
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].species, "mayunonushi", "HP が多いうちは変わらない");
  s.monsters[0].hp = Math.floor(monsterStats(s.monsters[0]).hp * (info.at ?? 0));
  s = reduce(s, { type: "wait" });
  const m = s.monsters[0];
  assert.equal(m.species, info.into);
  assert.equal(m.hp, Math.round(monsterStats(m).hp * (info.hpRate ?? 1)));
  assert.equal(s.events.filter((e) => e.kind === "phase").length, 1);
  s.monsters[0].hp = 1;
  s = reduce(s, { type: "wait" });
  assert.equal(s.monsters[0].species, info.into, "2 回目は起きない");
  assert.ok(!s.events.some((e) => e.kind === "phase"));
});

test("燭台: 4 隅に消えた燭台。乗ると灯り守りが下がる。ボスは interval ターンごとに灯った燭台を消す", () => {
  const info = /** @type {import("../src/data/bosses.js").BossInfo} */ (bossInfo("sumikui"));
  let s = arena("sumikui", { x: 9, y: 3 }, { x: 3, y: 2 });
  assert.equal(s.candles.length, 4);
  assert.ok(s.candles.every((c) => !c.lit));
  const strong = monsterPower(s.monsters[0]).def;
  s = reduce(s, { type: "move", dir: "w" }); // (2, 2) は燭台
  assert.equal(s.candles.filter((c) => c.lit).length, 1);
  assert.equal(s.monsters[0].ward, 3);
  assert.ok(monsterPower(s.monsters[0]).def < strong, "灯すと守りが下がる");
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))), "燭台の状態も保存できる");
  let snuffed = -1;
  for (let i = 0; i < (info.interval ?? 0) * 2 && snuffed < 0; i++) {
    s = reduce({ ...s, player: { ...s.player, x: 3, y: 3, hp: 999 }, monsters: s.monsters.map((m) => ({ ...m, x: 9, y: 3 })) }, { type: "wait" });
    if (s.candles.every((c) => !c.lit)) snuffed = i;
  }
  assert.ok(snuffed >= 0 && snuffed < (info.interval ?? 0), "interval ターン以内に消す");
  assert.equal(s.monsters[0].ward, 4);
});

test("燭台のボス以外は燭台を置かない", () => {
  for (const id of BOSS_CHOICES.filter((b) => bossInfo(b)?.style !== "candles")) assert.equal(arena(id, { x: 9, y: 3 }, { x: 2, y: 3 }).candles.length, 0);
});
