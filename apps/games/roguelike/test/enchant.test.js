// 惑わす者たちと、状態異常「魅了」「かすみ」（GD 83 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyTurn, enemyTurn } from "../src/core/ai.js";
import { copyState } from "../src/core/copy.js";
import { hitChance } from "../src/core/gear-effects.js";
import { pickSpecies } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { chooseSkill, useSkill } from "../src/core/skill-ai.js";
import { tickStatus } from "../src/core/skills.js";
import { ENCHANTER_SPECIES } from "../src/data/monsters3.js";
import { FLOORS } from "../src/data/rules.js";
import { SKILL_RULES } from "../src/data/skills.js";
import { themesForFloor } from "../src/data/themes/index.js";
import { unitEffects } from "../src/ui/effects.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] };
/** @param {string} row */
const room = (row) => fromAscii(["#######", row, "#.....#", "#######"], ROOM);

test("5 種は、出てくる階のすべてで住みかの景色に実際に出る", () => {
  assert.equal(ENCHANTER_SPECIES.length, 5);
  for (const s of ENCHANTER_SPECIES) {
    const themes = /** @type {readonly string[]} */ (s.themes);
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => themes.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) {
        used.add(t.id);
        const rng = createRng(7);
        assert.ok(Array.from({ length: 1500 }, () => pickSpecies(rng, f, t.id)).includes(s.id), `${s.id} ${f}F ${t.id}`);
      }
    }
    assert.equal(used.size, themes.length, s.id);
  }
});

test("魅了された敵は、ほかの敵を攻撃する。倒せば主人公の手柄", () => {
  const s = room("#@.mm.#");
  const [a, b] = s.monsters;
  a.ail.enchant = 3;
  b.hp = 1;
  const hp = s.player.hp;
  let down = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const d = copyState(s);
    enemyTurn(d, createRng(seed), d.monsters[0]);
    assert.equal(d.player.hp, hp);
    if (d.monsters.length === 1) { down++; assert.equal(d.kills, s.kills + 1); }
  }
  assert.ok(down > 15, String(down));
});

test("魅了された仲間と主人公は味方を打つ。HP 1 で止まり、倒れない", () => {
  const s = room("#@M.m.#");
  const [ally] = s.allies;
  s.player.hp = 2;
  ally.ail.enchant = 3;
  for (let seed = 1; seed <= 30; seed++) {
    const d = copyState(s);
    allyTurn(d, createRng(seed), d.allies[0], 0);
    assert.ok(d.player.hp >= 1 && d.status === "playing");
    assert.equal(d.monsters[0].hp, s.monsters[0].hp);
  }
  const t = room("#Mm@..#");
  t.player.ail.enchant = 3;
  t.allies[0].hp = 2;
  t.allies[0].x = t.player.x + 1; // 右に仲間、左に敵
  let hurt = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const next = reduce({ ...t, rngState: seed }, { type: "move", dir: "w" });
    const hits = next.events.filter((e) => e.kind === "attack" && e.attacker === "player");
    assert.ok(hits.every((e) => e.kind === "attack" && e.target === t.allies[0].id));
    if (hits.some((e) => e.kind === "attack" && e.hit)) hurt++;
  }
  assert.ok(hurt > 15, String(hurt));
});

test("魅了は中ボス・ぬしを狙わない。残りターンは毎ターン減って消える", () => {
  const s = room("#@M.m.#");
  const [ally] = s.allies;
  const [foe] = s.monsters;
  ally.skills = [{ id: "beguile", cd: 0 }];
  assert.ok(chooseSkill(s, ally, [foe], [s.player, ally]));
  assert.equal(chooseSkill(s, ally, [{ ...foe, nushi: true }], [s.player, ally]), null);
  assert.equal(chooseSkill(s, ally, [{ ...foe, home: { x: 4, y: 1 } }], [s.player, ally]), null);
  foe.ail.enchant = 2;
  foe.ail.haze = 1;
  assert.deepEqual(unitEffects(s, foe).map((e) => [e.id, e.turns]), [["enchant", 2], ["haze", 1]]);
  tickStatus(s, () => 10);
  assert.deepEqual([foe.ail.enchant, "haze" in foe.ail], [1, false]);
  tickStatus(s, () => 10);
  assert.equal("enchant" in foe.ail, false);
});

test("かすみで命中率が下がる。口づけの呪いは当たると毒にして HP を吸う", () => {
  const s = room("#@Mm..#");
  const [ally] = s.allies;
  const [foe] = s.monsters;
  const before = hitChance(s, foe);
  foe.ail.haze = 3;
  assert.ok(Math.abs(before - hitChance(s, foe) - SKILL_RULES.hazeHit) < 1e-9);
  foe.hp = 500;
  ally.hp = 1;
  ally.skills = [{ id: "cursekiss", cd: 0 }];
  let hits = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const d = copyState(s);
    useSkill(d, createRng(seed), d.allies[0], { slot: 0, targets: [d.monsters[0]] }, false);
    const hit = d.monsters[0].hp < 500;
    assert.equal(d.monsters[0].ail.poison > 0, hit);
    if (hit) { hits++; assert.ok(d.allies[0].hp > 1); }
  }
  assert.ok(hits > 15);
});
