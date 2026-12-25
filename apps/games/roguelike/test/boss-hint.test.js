// 大ボス戦のヒント（GD 102 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { bossHint } from "../src/core/boss-hint.js";
import { BOSS_HINT } from "../src/data/bosses.js";
import { speciesById } from "../src/data/monsters.js";
import { FLOORS } from "../src/data/rules.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 出会ったあとの、ほかの敵がいない大ボス戦。inside なら大ボスの見える所に立つ（GD 255 章。そうでなければ部屋の入口） @param {string} id */
function fight(id, inside = true) {
  const s = createGame(5, { startFloor: FLOORS.last, boss: id, nearBoss: true, startLevel: 18 });
  const boss = /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => speciesById(m.species).boss));
  const room = /** @type {import("../src/core/dungeon.js").Room} */ (s.bossRoom);
  return { ...s, player: inside ? { ...s.player, x: room.x, y: room.y } : s.player, bossMet: true, monsters: [{ ...boss, sleep: 999 }] };
}
/** 待つだけで n ターン進め、ヒントの出たターンを集める @param {GameState} s @param {number} n */
function hintTurns(s, n) {
  const hp = 999;
  const out = [];
  for (let t = 1; t <= n; t++) {
    s = { ...reduce(s, { type: "wait" }), player: { ...s.player, hp } };
    if (s.events.some((e) => e.kind === "hint")) out.push(t);
  }
  return { s, out };
}

test("通りにくいまま続くと、はじめの数ターンのあとと、そのあと一定の間隔で出る。灯すと数え直す", () => {
  const { first, every } = BOSS_HINT;
  const { s, out } = hintTurns(fight("sumikui"), first + every);
  assert.deepEqual(out, [first, first + every]);
  assert.match(s.log.join("\n"), /ヒント: .*燭台を全部灯そう（0\/4）/);
  const lit = { ...s, candles: s.candles.map((c, i) => ({ ...c, lit: i === 0 })) };
  assert.deepEqual(hintTurns(lit, every - 1).out, [], "解き進めている間は出さない");
  const locked = { ...s, monsters: s.monsters.map((m) => ({ ...m, locked: true })) };
  assert.deepEqual(hintTurns(locked, first).out, [first], "守りが固まったら数え直す");
});

test("ボスごとのヒント: 攻撃がふつうに通るときは出ない。出会う前も出ない", () => {
  const text = (/** @type {string} */ id, /** @type {object} */ boss = {}, /** @type {object} */ state = {}) => { const s = { ...fight(id), ...state }; return bossHint(s, { ...s.monsters[0], ...boss })?.text ?? null; };
  assert.match(text("ooguro") ?? "", /突進.*残り 4 層/);
  assert.equal(text("ooguro2", { species: "ooguro2", armor: 0 }), null);
  assert.equal(text("nagihara"), null);
  assert.match(text("nagihara", { locked: true, held: 1, wind: { dir: "e", turn: 0, at: 2 } }, { turn: 0 }) ?? "", /柱の陰.*1\/3.*東へ あと 3/);
  assert.equal(text("mayunonushi"), null);
  assert.match(text("mayunonushi", {}, { marks: [{ kind: "egg", x: 1, y: 1, t: 3 }] }) ?? "", /卵/);
  assert.equal(text("sumikui", { exposed: 99 }), null, "ひるんでいる間");
  assert.deepEqual(hintTurns({ ...fight("sumikui", false), bossMet: false }, 8).out, []);
});
