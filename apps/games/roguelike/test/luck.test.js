// 運（GD 54 章）: 会心率と回避率、上限、敵とぬしの違い、装備。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { critChance, evadeChance } from "../src/core/gear-effects.js";
import { enemyAttack, playerAttack } from "../src/core/actions.js";
import { copyState } from "../src/core/copy.js";
import { monsterStats } from "../src/core/monster.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { playerSheet } from "../src/ui/sheet-text.js";
import { LUCK } from "../src/data/rules.js";
import { ITEMS } from "../src/data/items.js";
import { SPECIES } from "../src/data/monsters.js";
import { fromAscii } from "./helpers.js";

const near = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} / ${b}`);
const room = () => {
  const s = fromAscii(["######", "#@mM.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  s.player.hp = s.monsters[0].hp = 9999;
  return s;
};

test("主人公: Lv 1 は運 3、Lv 10 は運 8。1 につき会心 1%・回避 0.5%", () => {
  const s = room();
  assert.equal(playerPower(s).luk, 3);
  s.player.level = 10;
  assert.equal(playerPower(s).luk, 8);
  near(critChance(s, s.player), 0.08);
  near(evadeChance(s, s.player), 0.04);
  assert.match(playerSheet(s).lines.join("\n"), /運 8[\s\S]*会心 8%　回避 4%/);
});

test("運で上がる分には上限がある。装備とパッシブの効果はその上に足す", () => {
  const s = room();
  s.allies[0].level = 30;
  s.allies[0].scale = 20;
  near(critChance(s, s.allies[0]), LUCK.critMax);
  near(evadeChance(s, s.allies[0]), LUCK.evadeMax);
  s.allies[0].equipment.weapon = "thunderspear";
  near(critChance(s, s.allies[0]), LUCK.critMax + 0.2);
});

test("敵は回避だけ。ぬしは会心も出す。眠っている敵は運でかわせない", () => {
  const s = room();
  const m = s.monsters[0];
  assert.equal(critChance(s, m), 0);
  near(evadeChance(s, m), monsterStats(m).luk * LUCK.evade);
  m.nushi = true;
  near(critChance(s, m), monsterStats(m).luk * LUCK.crit);
  m.ail.sleep = 3;
  assert.equal(evadeChance(s, m), 0);
  m.ail.sleep = 0;
  m.dormant = true;
  assert.equal(evadeChance(s, m), 0);
});

test("実際の攻撃: ぬしの会心、敵がかわす、ふつうの敵は会心を出さない", () => {
  const run = (/** @type {boolean} */ nushi) => {
    const s = room();
    if (nushi) s.monsters[0].nushi = true;
    const logs = [];
    for (let seed = 1; seed <= 400; seed++) {
      const d = copyState(s);
      enemyAttack(d, createRng(seed), d.monsters[0], d.player);
      playerAttack(d, createRng(seed + 1000), 0);
      logs.push(...d.log);
    }
    return logs;
  };
  assert.ok(run(true).some((l) => l.startsWith("モコリの会心")));
  const plain = run(false);
  assert.ok(!plain.some((l) => l.startsWith("モコリの会心")));
  assert.ok(plain.some((l) => l.startsWith("モコリはひらり")));
  assert.ok(plain.some((l) => l.startsWith("あなたの会心")) && plain.some((l) => l.startsWith("あなたはひらり")));
});

test("どの種族も運を持つ（大ボスは 0）。運の装飾の説明は計算と合う", () => {
  for (const s of SPECIES) assert.ok(s.boss ? s.base.luk === 0 && s.growth.luk === 0 : s.base.luk > 0 && s.growth.luk > 0, s.id);
  const gear = ITEMS.filter((i) => i.bonus?.luk);
  assert.equal(gear.length, 2);
  for (const i of gear) {
    const luk = i.bonus?.luk ?? 0;
    assert.ok(i.description.includes(`会心 +${luk * LUCK.crit * 100}%、回避 +${luk * LUCK.evade * 100}%`), i.id);
    const s = room();
    const before = allyPower(s.allies[0]).luk;
    s.allies[0].equipment.accessory = i.id;
    assert.equal(allyPower(s.allies[0]).luk, before + luk);
  }
});
