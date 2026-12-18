import { DIRECTIONS, step } from "@kit/grid";
import { canStep } from "../src/core/map.js";
import { covers } from "../src/core/body.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { createBoss } from "../src/core/monster.js";
import { pickBoss, setupBossRoom } from "../src/core/boss-ai.js";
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

test("大ボスは 5 体。冒険ごとにゲームの乱数で選ぶ（同じシードなら同じ）。開発用の指定も効く", () => {
  assert.equal(BOSS_CHOICES.length, 5);
  for (const id of BOSS_CHOICES) assert.ok(speciesById(id).boss && bossInfo(id), id);
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const a = pickBoss(createRng(seed));
    assert.equal(pickBoss(createRng(seed)), a);
    seen.add(a);
  }
  assert.equal(seen.size, 5, "どれも選ばれる");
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


test("ヴィンナギの範囲攻撃は仲間の足元も狙い、主人公が 1 歩でよけられるマスを必ず残す。予告したターンにも動く", () => {
  for (const allies of [[{ x: 4, y: 3 }], [{ x: 5, y: 2 }, { x: 7, y: 2 }, { x: 5, y: 4 }]]) {
    const s = arena("nagihara", { x: 9, y: 3 }, { x: 6, y: 3 });
    const extra = fromAscii(["#####", "#@M.#", "#####"]).allies[0];
    s.allies = allies.map((p, i) => ({ ...extra, ...p, id: 200 + i }));
    const before = { x: s.monsters[0].x, y: s.monsters[0].y };
    const next = reduce(s, { type: "wait" });
    const cells = next.monsters[0].omen?.cells ?? [];
    const inside = (/** @type {{ x: number, y: number }} */ p) => cells.some((c) => c.x === p.x && c.y === p.y);
    const taken = [...next.monsters, ...next.allies];
    const free = DIRECTIONS.map((d) => step(next.player, d)).filter((p) => canStep(next.map, next.player, p) && !taken.some((u) => covers(u, p)));
    assert.ok(inside(next.player) && free.some((p) => !inside(p)), "よけられる");
    if (allies.length === 1) {
      assert.ok(inside(next.allies[0]), "仲間の足元も光る");
      assert.notDeepEqual({ x: next.monsters[0].x, y: next.monsters[0].y }, before, "構えながら近づく");
    }
  }
});
