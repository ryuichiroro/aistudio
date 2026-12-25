// 続く大技（GD 249.5）: 若葉の息吹、群れの鼓動と HP の戻し方、途中セーブ。覚え方と攻撃の大技は hero-arts.test.js。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { endBeat, startBeat } from "../src/core/beat.js";
import { retry } from "../src/core/checkpoint.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { equip } from "../src/core/equipment.js";
import { addItem } from "../src/core/bag.js";
import { createMidBoss } from "../src/core/monster.js";
import { spitOut } from "../src/core/midboss-guard.js";
import { allyGainExp, expForNext, gainExp } from "../src/core/progress.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { reviveAlly } from "../src/core/revive.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { SAVE } from "../src/data/rules.js";
import { ITEMS } from "../src/data/items.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** 敵のいない部屋で、受付中の主人公と仲間 2 体 @param {"B" | "C"} hero @param {string} art */
function calm(hero, art) {
  const s = fromAscii(["#######", "#.@MU.#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  Object.assign(s, { hero, encore: { until: s.turn } });
  Object.assign(s.player, { art, level: 20, skills: [{ id: hero === "B" ? "tailwind" : "incite", cd: 0 }] });
  for (const a of s.allies) a.level = 20;
  s.player.hp = playerPower(s).hp;
  for (const a of s.allies) a.hp = allyPower(a).hp;
  return s;
}
const wait = (/** @type {GameState} */ s, n = 1) => { for (let i = 0; i < n; i++) s = reduce(s, { type: "wait" }); return s; };
const party = (/** @type {GameState} */ s) => [s.player, ...s.allies].map((u) => u.hp);
const full = (/** @type {GameState} */ s) => [playerPower(s).hp, ...s.allies.map((a) => allyPower(a).hp)];

test("若葉の息吹: 使ったターンの終わりから 3 回、全員が 20% ずつ回復する。重ねがけはしない", () => {
  const s = calm("B", "leafbreath");
  s.player.hp = 1;
  for (const a of s.allies) a.hp = 1;
  let next = reduce(s, { type: "art" });
  const heals = [];
  for (let i = 0; i < 4; i++) {
    heals.push(next.events.filter((e) => e.kind === "heal").length);
    if (i === 0) {
      assert.deepEqual(next.breath, { turns: 2, rate: 0.2 });
      next.allies.forEach((a) => assert.ok(a.hp >= 1 + Math.floor(allyPower(a).hp * 0.2)));
      const again = reduce({ ...next, encore: { until: next.turn } }, { type: "art" });
      assert.deepEqual(again.breath, { turns: 2, rate: 0.2 }, "回数が戻るだけ");
    }
    next = wait(next);
  }
  assert.deepEqual(heals, [3, 3, 3, 0]);
  assert.equal(next.breath, undefined);
});

test("群れの鼓動: 5 ターン 2 倍。切れると割合のまま戻り、1 は残る。4 倍にはならない", () => {
  const s = calm("C", "packbeat");
  const before = full(s);
  s.allies[1].hp = 1;
  let next = reduce(s, { type: "art" });
  assert.deepEqual(full(next), before.map((n) => n * 2));
  assert.equal(next.player.hp, before[0] * 2);
  next = wait(next, 2);
  next = reduce({ ...next, player: { ...next.player, artCd: 0 }, encore: { until: next.turn } }, { type: "art" });
  assert.deepEqual(full(next), before.map((n) => n * 2), "もう一度使っても 2 倍のまま");
  assert.equal(next.player.beat?.turns, 4, "ターンは戻る");
  next.player.hp = 1;
  next.allies[0].hp = Math.floor(before[1]);
  next = wait(next, 3);
  assert.equal(next.player.beat?.turns, 1);
  next.allies[0].hp = before[1];
  next.player.hp = 1;
  next.player.regen = 0;
  next = wait(next);
  assert.deepEqual(full(next), before);
  assert.equal(next.player.hp, 1);
  assert.ok(Math.abs(next.allies[0].hp - before[1] / 2) <= 1);
  assert.ok([next.player, ...next.allies].every((u) => !("beat" in u)));
});

test("群れの鼓動: 途中で加わった仲間には掛からない", () => {
  const next = reduce(calm("C", "packbeat"), { type: "art" });
  const late = { ...next.allies[0], id: 77, x: 1, y: 2 };
  delete late.beat;
  late.hp = allyPower(late).hp;
  next.allies.push(late);
  const after = wait(next);
  assert.equal(after.allies[2].beat, undefined);
  assert.equal(allyPower(after.allies[2]).hp, late.hp);
});

test("群れの鼓動: レベルアップ・装備の付け外し・復活・やり直し・飲み込まれた仲間で、HP が増えたまま残らない", () => {
  const s = reduce(calm("C", "packbeat"), { type: "art" });
  const rng = createRng(1);
  gainExp(s, rng, expForNext(22) - s.player.exp);
  allyGainExp(s, rng, s.allies[0], expForNext(22) - s.allies[0].exp);
  Object.assign(s, { levelChoice: null, artChoice: undefined, allyPick: null, skillOffer: null });
  assert.ok(party(s).every((hp, i) => hp <= full(s)[i]));
  assert.equal(s.player.hp, playerPower(s).hp, "満タンで上がれば満タンのまま");
  const gear = /** @type {import("../src/data/items.js").ItemKind} */ (ITEMS.find((i) => i.effect === "equip" && (i.bonus?.hp ?? 0) > 0));
  addItem(s, gear.id);
  equip(s, s.inventory.indexOf(gear.id), "player");
  s.player.hp = playerPower(s).hp;
  const worn = reduce(s, { type: "unequip", target: "player", slot: /** @type {any} */ (gear.slot) });
  assert.equal(worn.player.hp, playerPower(worn).hp);
  const [eaten, back] = s.allies;
  endBeat(eaten); // 飲み込むとき（midboss-styles.js）と同じ
  assert.ok(eaten.hp <= allyPower(eaten).hp);
  reviveAlly(s, back, 1);
  assert.equal(back.beat, undefined);
  assert.equal(back.hp, allyPower(back).hp);
  const saved = { ...s, allies: s.allies.map((a) => ({ ...a })), player: { ...s.player } };
  for (const a of saved.allies) startBeat(a, 2, 5);
  const again = retry({ ...s, status: "dead", checkpoint: saved });
  assert.deepEqual(party(again), full(again));
  assert.ok([again.player, ...again.allies].every((u) => !u.beat));
});

test("群れの鼓動: 飲み込まれた仲間は、元の HP に戻ってから吐き出される", () => {
  const s = fromAscii(["############", "#@M........#", "#..........#", "#..........#", "#..........#", "############"], { rooms: [{ x: 1, y: 1, w: 10, h: 4 }] });
  const m = createMidBoss(createRng(3), { id: 50, species: "marunomigame", floor: 3, x: 3, y: 1 });
  Object.assign(m, { skills: [], alert: 0 });
  Object.assign(s, { hero: "C", monsters: [m], nextId: 60 });
  Object.assign(s.player, { level: 6, hp: 999 });
  s.allies[0].tactic = "follow";
  s.allies[0].hp = allyPower(s.allies[0]).hp;
  startBeat(s.allies[0], 2, 5);
  let next = s;
  for (let i = 0; i < 4 && next.allies.length > 0; i++) next = wait(next);
  const held = next.monsters.find((x) => x.swallowed);
  assert.ok(held?.swallowed, "飲み込まれた");
  assert.equal(held.swallowed.ally.beat, undefined);
  spitOut(next, held);
  assert.ok(next.allies[0].hp <= allyPower(next.allies[0]).hp);
});

test("受付中と効果中に保存して再開しても、続きが同じ。形の壊れた値は読まない", () => {
  for (const s of [calm("B", "leafbreath"), calm("C", "packbeat")]) {
    s.encore = { until: s.turn + 2 };
    const steps = [s, reduce(s, { type: "art" })];
    for (const now of steps) {
      const loaded = JSON.parse(JSON.stringify(now));
      assert.ok(isSavedGame(loaded));
      const act = (/** @type {GameState} */ g) => reduce(reduce(g, { type: "art" }), { type: "wait" });
      assert.deepEqual(act(loaded), act(now));
      assert.ok(!isSavedGame({ ...loaded, encore: { until: "x" } }));
      assert.ok(!isSavedGame({ ...loaded, artChoice: { level: 5, options: ["rockbreak"] } }));
      assert.ok(!isSavedGame({ ...loaded, player: { ...loaded.player, art: "rockbreak" } }));
    }
  }
  const choosing = createGame(3, { hero: "A", startLevel: 10 });
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(choosing))));
});

test("前の版の途中セーブも読める。大技はまだ覚えていない", () => {
  assert.equal(SAVE.version, 22);
  for (const hero of [undefined, /** @type {const} */ ("A")]) {
    const old = JSON.parse(JSON.stringify(reduce(createGame(5, { hero }), { type: "choose", index: 0 })));
    const next = migrateSavedGame(old, 18);
    assert.ok(isSavedGame(next));
    assert.deepEqual([next.player.art, next.artChoice, next.encore], [undefined, undefined, undefined]);
  }
});
