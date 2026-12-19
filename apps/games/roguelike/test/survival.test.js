import { test } from "node:test";
import assert from "node:assert/strict";
import { tickSurvival } from "../src/core/survival.js";
import { reduce } from "../src/core/reduce.js";
import { playerStats } from "../src/core/stats.js";
import { REGEN, SATIETY } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 敵のいない小部屋 */
const room = () => fromAscii(["#####", "#.@.#", "#####"]);

/**
 * tickSurvival を n ターン分まわす（ターンを進めてから呼ぶ。reduce と同じ順）。
 * @param {GameState} s
 * @param {number} n
 */
function run(s, n) {
  for (let i = 0; i < n && s.status === "playing"; i++) {
    s.turn += 1;
    tickSurvival(s);
  }
}

test("満腹度は data の decayInterval ターンごとにちょうど 1 減り、20 で警告する", () => {
  const s = room();
  run(s, SATIETY.decayInterval - 1);
  assert.equal(s.player.satiety, SATIETY.start, "間隔の手前では減らない");
  run(s, 1);
  assert.equal(s.player.satiety, SATIETY.start - 1);
  run(s, SATIETY.decayInterval * 9);
  assert.equal(s.player.satiety, SATIETY.start - 10, "間隔 10 回分で 10 減る");
  s.player.satiety = 21;
  run(s, SATIETY.decayInterval);
  assert.equal(s.player.satiety, 20);
  assert.equal(s.log.at(-1), "お腹が空いてきた。");
});

test("足踏みでも満腹度が減る（reduce を通す）", () => {
  let s = room();
  for (let i = 0; i < SATIETY.decayInterval; i++) s = reduce(s, { type: "wait" });
  assert.equal(s.player.satiety, SATIETY.start - 1);
});

test("組み合わせ 1: 満腹度あり・HP が減っている → 回復する。約 150 ターンで 0 付近から全回復", () => {
  for (const level of [1, 5, 12]) {
    const s = room();
    s.player.level = level;
    const max = playerStats(level).hp;
    s.player.hp = 1;
    s.player.satiety = SATIETY.max * 10; // 途中で 0 にならないように
    let turns = 0;
    while (s.player.hp < max) { run(s, 1); turns += 1; }
    assert.ok(turns <= REGEN.fullTurns && turns >= REGEN.fullTurns - Math.ceil(REGEN.fullTurns / max), `Lv${level}: ${turns} ターン`);
  }
});

test("端数は貯まり、貯まった整数分だけ回復して最大 HP を超えない", () => {
  const s = room();
  const max = playerStats(1).hp; // 20 → 1 ターン 20/150 HP
  s.player.hp = max - 2;
  const turnsPerHp = Math.ceil(REGEN.fullTurns / max);
  run(s, turnsPerHp - 1);
  assert.equal(s.player.hp, max - 2, "端数だけでは回復しない");
  assert.equal(s.player.regen, (turnsPerHp - 1) * max);
  run(s, 1);
  assert.equal(s.player.hp, max - 1);
  assert.equal(s.player.regen, turnsPerHp * max - REGEN.fullTurns, "余りは持ち越す");
  run(s, 200);
  assert.equal(s.player.hp, max);
});

test("組み合わせ 2: 満腹度あり・HP 満タン → 変わらず、端数も貯めない", () => {
  const s = room();
  const max = playerStats(1).hp;
  run(s, 30);
  assert.equal(s.player.hp, max);
  assert.equal(s.player.regen, 0);
});

test("組み合わせ 3: 満腹度 0 → 回復せず毎ターン HP が 1 減り、端数も増えない。0 で力尽きる", () => {
  const s = room();
  s.player.satiety = 0;
  s.player.hp = 10;
  s.player.regen = 37;
  run(s, 3);
  assert.equal(s.player.hp, 10 - SATIETY.starveDamage * 3);
  assert.equal(s.player.satiety, 0, "0 より下には減らない");
  assert.equal(s.player.regen, 37);
  run(s, 20);
  assert.equal(s.player.hp, 0);
  assert.equal(s.status, "dead");
});

test("満腹度が 1 から 0 になったターンから減り始め、警告が出る", () => {
  const s = room();
  s.player.satiety = 1;
  s.player.hp = 10;
  s.turn = SATIETY.decayInterval - 1;
  run(s, 1);
  assert.equal(s.player.satiety, 0);
  assert.equal(s.player.hp, 9);
  assert.match(s.log.at(-1) ?? "", /体力が削れていく/);
});
