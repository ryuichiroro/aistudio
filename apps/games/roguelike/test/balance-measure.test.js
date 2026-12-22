import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyDowns, heroKiller, recordZap } from "../scripts/balance-events.js";
import { LATE_SPECIES, measurementStart, stockSpeciesFor } from "../scripts/balance-stock.js";
import { measureRun } from "../scripts/measure.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { copyState } from "../src/core/copy.js";
import { chooseSkill, useSkill } from "../src/core/skill-ai.js";
import { STAT_KEYS } from "../src/data/rules.js";

test("計測項目と同行指定の追加で fff6329 の手持ちなしの結果が変わらない", () => {
  const baseline = [
    ["normal", 1, "cleared", 5, 3147],
    ["normal", 2, "dead", 2, 615],
    ["normal", 4, "dead", 1, 191],
    ["hard", 1, "dead", 1, 18],
    ["nushiDen", 2, "dead", 2, 859],
  ];
  for (const [dungeon, seed, result, floor, turns] of baseline) {
    const run = measureRun(seed, "careful", true, dungeon);
    assert.deepEqual([run.result, run.floor, run.turns], [result, floor, turns], `${dungeon} / ${seed}`);
    assert.equal(run.floors[0].allies, 0);
    assert.equal(run.stock, undefined);
  }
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
    assert.equal(ally.role, "tank");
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
