import test from "node:test";
import assert from "node:assert/strict";
import { classAdvice } from "../src/core/class-advice.js";
import { createRng } from "@kit/rng";
import { allyDowns, heroKiller, recordZap } from "../scripts/balance-events.js";
import { LATE_SPECIES, measurementStart, stockSpeciesFor } from "../scripts/balance-stock.js";
import { MATE_SLOTS, matesFor, withBestMates } from "../scripts/balance-mates.js";
import { measureRun } from "../scripts/measure.js";
import { during, settle, startWith } from "../scripts/balance-conditions.js";
import { quickDowns } from "../scripts/balance-quick.js";
import { withPerks } from "../src/core/achievements.js";
import { createGame } from "../src/core/new-game.js";
import { ACHIEVEMENTS } from "../src/data/achievements.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { copyState } from "../src/core/copy.js";
import { chooseSkill, useSkill } from "../src/core/skill-ai.js";
import { STAT_KEYS } from "../src/data/rules.js";

test("同行の指定がなければ、ふつうに始めた冒険と同じ（解放した実績の能力だけ反映）", () => {
  for (const dungeon of ["normal", "hard", "nushiDen"]) {
    for (const seed of [1, 2, 4]) {
      const plain = createGame(seed, { dungeon });
      const done = ACHIEVEMENTS.filter((a) => a.unlocks === dungeon).map((a) => a.id);
      assert.deepEqual(measurementStart(seed, dungeon), withPerks(plain, done), `${dungeon} / ${seed}`);
    }
  }
  const run = measureRun(4, "careful");
  assert.equal(run.floors[0].allies, 0);
  assert.equal(run.stock, undefined);
});

test("条件: locked はロックして始め、切り分け用の印は 1 手ごとに外れる", () => {
  const state = createGame(1);
  assert.equal(startWith(state, "locked").classLocked, true);
  assert.equal(startWith(state, "noClass"), state);
  const move = /** @type {const} */ ({ type: "wait" });
  const join = /** @type {const} */ ({ type: "recruit", accept: true });
  assert.equal(during(state, move, "noClass", false), state);
  assert.equal(during(state, move, "sure", false).charm, true);
  assert.equal(during(state, join, "sure", false), state);
  assert.equal(during(state, join, "noClassSure", false).classLocked, true);
  assert.equal(during(state, join, "noClassSure", true), state);
  assert.deepEqual(settle(during(state, move, "noClassSure", false), "noClassSure"), state);
});

test("HP 満タンから 1 ターンで倒れた例を、1 回の技・同じ敵の 2 回の行動・複数の敵に分ける", () => {
  const at = { x: 2, y: 2 };
  const before = measurementStart(1, "hard", LATE_SPECIES[0]);
  const [foe, other] = before.monsters;
  const ids = [101, 102, 103, 104];
  before.allies = ids.map((id) => ({ ...before.allies[0], id }));
  before.allies[3].hp -= 1;
  const cast = { kind: "skill", at, unit: foe.id, skill: "burn" };
  const hit = (attacker, target, skill) => ({ kind: "attack", from: at, to: at, attacker, target, hit: true, damage: 4, ...(skill ? { skill } : {}) });
  const down = (id) => ({ kind: "allyDown", id, at });
  const after = { ...copyState(before), events: [
    cast, hit(foe.id, 101, "burn"), hit(foe.id, 101, "burn"), down(101),
    hit(foe.id, 102), cast, hit(foe.id, 102, "burn"), down(102),
    hit(foe.id, 103), hit(other.id, 103), down(103),
    hit(foe.id, 104), down(104),
  ] };
  const downs = quickDowns(before, after, (a) => allyPower(a).hp);
  assert.deepEqual(downs.map((d) => [d.way, d.species, d.skill]), [["one", foe.species, "burn"], ["double", foe.species, "burn"], ["many", other.species, ""]]);
});

test("ストックから指定の通常種が出発時の同行枠に Lv1 で入る", () => {
  const species = LATE_SPECIES.find((id) => measurementStart(1, "hard", id).allies[0].skills.some((s) => s.id === "zap"));
  assert.ok(species);
  for (const dungeon of ["hard", "nushiDen"]) {
    const solo = measurementStart(1, dungeon);
    const run = measurementStart(1, dungeon, species);
    assert.equal(run.turn, 0);
    assert.equal(run.dungeon, dungeon);
    assert.equal(run.rngState, solo.rngState);
    assert.deepEqual(run.map, solo.map);
    assert.deepEqual(run.monsters, solo.monsters);
    assert.equal(run.bossUnlock, undefined);
    assert.equal(run.allyRate, undefined);
    assert.equal(run.allies.length, 1);
    const [ally] = run.allies;
    assert.equal(ally.species, species);
    assert.equal(ally.level, 1);
    assert.equal(ally.exp, 0);
    assert.equal(ally.role, classAdvice({ species, ivs: ally.ivs, skills: [] }).best, "いちばん点の高いクラス");
    assert.equal(ally.hp, allyPower(ally).hp);
    assert.ok(ally.stockId > 0);
    assert.deepEqual(STAT_KEYS.map((stat) => ally.ivs[stat]), [8, 8, 8, 8, 8]);
  }
  const counts = LATE_SPECIES.map((id) => Array.from({ length: 200 }, (_, i) => stockSpeciesFor(i + 1)).filter((species) => species === id).length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  assert.equal(LATE_SPECIES[0], stockSpeciesFor(LATE_SPECIES.length + 1));
});

test("離脱イベントごとにとどめの区分を数え、移動や消失を離脱と数えない", () => {
  const at = { x: 2, y: 2 };
  const before = measurementStart(1, "hard", LATE_SPECIES[0]);
  const [foe] = before.monsters;
  const ids = [101, 102, 103, 104, 105, 106];
  before.allies = ids.map((id) => ({ ...before.allies[0], id }));
  const after = { ...copyState(before), turn: 1, allies: [] };
  after.player.hp = Math.floor(playerPower(after).hp / 2);
  const hit = (attacker, target, skill) => ({ kind: "attack", from: at, to: at, attacker, target, hit: true, damage: 4, ...(skill ? { skill } : {}) });
  const down = (id) => ({ kind: "allyDown", id, at });
  after.events = [
    hit(foe.id, 101), down(101),
    hit(foe.id, 102, "venom"), down(102),
    hit("player", 103, "burn"), down(103),
    hit(foe.id, 104), { kind: "venom", unit: 104, at, amount: 1 }, down(104),
    { kind: "blast", cells: [at] }, hit(foe.id, 105), down(105),
  ];
  const ratio = after.player.hp / playerPower(after).hp;
  assert.deepEqual(allyDowns(before, after), [
    { id: 101, floor: 1, cause: "enemyAttack", hpAfterTurn: ratio },
    { id: 102, floor: 1, cause: "enemySkill", hpAfterTurn: ratio },
    { id: 103, floor: 1, cause: "partySkill", hpAfterTurn: ratio },
    { id: 104, floor: 1, cause: "other", hpAfterTurn: ratio },
    { id: 105, floor: 1, cause: "enemySkill", hpAfterTurn: ratio },
  ]);
  after.events = [hit(foe.id, "player", "burn")];
  assert.equal(heroKiller(before, after)?.id, foe.id);
  after.events.push({ kind: "venom", unit: "player", at, amount: 1 });
  assert.equal(heroKiller(before, after), null);
});

test("しびれ放電の付与を駒ごとに数え、次のターンだけ足止めを数える", () => {
  const before = measurementStart(1, "nushiDen", LATE_SPECIES[0]);
  const after = copyState(before);
  const [foe] = after.monsters;
  const [ally] = after.allies;
  foe.skills = [{ id: "zap", cd: 0 }];
  useSkill(after, createRng(1), foe, { slot: 0, targets: [after.player, ally] }, true);
  after.turn = 1;
  after.player.ail.bind -= 1;
  ally.ail.bind -= 1;
  const targets = new Set();
  const tally = { partyHits: 0, friendlyHits: 0, playerBoundTurns: 0, allyBoundTurns: 0, unmatchedHits: 0 };
  recordZap(before, after, targets, tally);
  assert.deepEqual(tally, { partyHits: 2, friendlyHits: 0, playerBoundTurns: 0, allyBoundTurns: 0, unmatchedHits: 0 });

  const next = copyState(after);
  next.turn += 1;
  next.player.ail.bind = 0;
  next.allies[0].ail.bind = 0;
  recordZap(after, next, targets, tally);
  recordZap(next, { ...next, turn: 3 }, targets, tally);
  assert.deepEqual(tally, { partyHits: 2, friendlyHits: 0, playerBoundTurns: 1, allyBoundTurns: 1, unmatchedHits: 0 });

  const friend = next.allies[0];
  friend.skills = [{ id: "zap", cd: 0 }];
  const enemy = { ...next.monsters[0], x: next.player.x, y: next.player.y, ail: { bind: 0, poison: 0, sleep: 0 } };
  const choice = chooseSkill(next, friend, [enemy], [next.player, friend], ["status"]);
  assert.ok(choice);
  useSkill(next, createRng(1), friend, choice, false);
  recordZap(after, next, targets, tally);
  assert.equal(tally.partyHits, 2);
  assert.equal(tally.friendlyHits, 0);
});

test("優秀な仲間（mates=best）は上位 2 段階の個体値・Lv1 で上限の 2 体。付けなければ、ふつうの計測と同じ", () => {
  assert.equal(MATE_SLOTS, 2);
  const pairs = new Set();
  for (let seed = 1; seed <= 25; seed++) {
    const start = measurementStart(seed, "nushiDen", undefined, "A");
    const { allies, ...rest } = withBestMates(start, seed);
    assert.equal(start.allies.length, 0, "もとの state は変えない");
    assert.deepEqual(allies.map((a) => [a.species, a.level, a.ivs]), matesFor(seed).map((m) => [m.species, 1, m.ivs]));
    assert.deepEqual(matesFor(seed).map((m) => m.rank), ["SS", "S"]);
    assert.deepEqual([rest.player, rest.monsters], [start.player, start.monsters]);
    pairs.add(allies.map((a) => a.species).join());
  }
  assert.equal(pairs.size, 25);
});
