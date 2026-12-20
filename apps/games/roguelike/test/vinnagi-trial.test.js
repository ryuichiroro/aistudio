import test from "node:test";
import assert from "node:assert/strict";
import { readStart } from "../src/start.js";
import { allyFromOffer } from "../src/core/allies.js";
import { damageEnemy } from "../src/core/actions.js";
import { monsterStats } from "../src/core/monster.js";
import { playTurn } from "../src/core/turn.js";

/** @param {import("../src/core/reduce.js").GameState} state */
function findBoss(state) {
  const boss = state.monsters.find((m) => m.vinnagiForm !== undefined);
  assert.ok(boss);
  return boss;
}

test("氷から炎、炎から氷炎へ全快で変身し、同じ攻撃の追撃と残りの手番を中断する", () => {
  const start = readStart("?debug=boss-vinnagi-rework&seed=1&quick=1");
  assert.ok(start.debug);
  assert.ok(start.direct);
  let state = start.newGame(start.firstSeed());
  assert.equal(state.player.hp, 999);
  const initial = findBoss(state);
  assert.equal(initial.name, "ヴィンナギ（氷）");
  assert.equal(initial.vinnagiForm, 0);
  const ally = allyFromOffer(state, { species: "mokori", level: 4, ivs: initial.ivs, x: state.player.x, y: state.player.y, shiny: false, skills: [] });
  ally.ail.poison = 2;
  ally.buff = { atk: 1.2, def: 1, turns: 2 };
  state.allies.push(ally);
  state.player.ail.bind = 2;
  for (const form of [1, 2]) {
    const before = state;
    state = playTurn(state, (draft, rng) => {
      const boss = findBoss(draft);
      damageEnemy(draft, rng, boss, boss.hp * 2, draft.player);
      damageEnemy(draft, rng, boss, boss.hp * 2, draft.player);
    });
    const boss = findBoss(state);
    assert.equal(boss.vinnagiForm, form);
    assert.equal(boss.id, initial.id);
    assert.equal(boss.hp, monsterStats(boss).hp);
    assert.ok(boss.hp > 0);
    assert.equal(state.turn, before.turn + 1);
    assert.deepEqual(state.player, before.player);
    assert.deepEqual(state.allies, before.allies);
    assert.equal(state.events.filter((e) => e.kind === "phase" && e.interruptingBoss === boss.id).length, 1);
  }
  const cleared = playTurn(state, (draft, rng) => {
    const boss = findBoss(draft);
    damageEnemy(draft, rng, boss, boss.hp, draft.player);
  });
  assert.equal(cleared.status, "cleared");
});

test("ターン末の毒でも一度だけ変身し、従来のヴィンナギ戦は試作モードにならない", () => {
  const trial = readStart("?debug=boss-vinnagi-rework&seed=1").newGame(1);
  const boss = findBoss(trial);
  assert.ok(boss.hp > 10);
  boss.hp = 1;
  boss.sleep = 2;
  boss.ail.poison = 1;
  const after = playTurn(trial, () => {});
  assert.equal(findBoss(after).vinnagiForm, 1);
  assert.equal(findBoss(after).hp, monsterStats(findBoss(after)).hp);
  assert.equal(after.turn, trial.turn + 1);
  assert.ok(readStart("?debug=boss-winragi").direct);
  assert.ok(readStart("?debug=boss-nagihara").newGame(1).monsters.every((m) => m.vinnagiForm === undefined));
});
