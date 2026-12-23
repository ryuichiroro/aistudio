// 運（GD 54 章）: 会心率と回避率、上限、敵とぬしの違い、装備。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { activeLuck, critChance, evadeChance, hitChance, rollEvade } from "../src/core/gear-effects.js";
import { enemyAttack, playerAttack } from "../src/core/actions.js";
import { createGame } from "../src/core/reduce.js";
import { copyState } from "../src/core/copy.js";
import { monsterStats } from "../src/core/monster.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { playerSheet } from "../src/ui/sheet-text.js";
import { gainExp, allyGainExp } from "../src/core/progress.js";
import { offerWeight } from "../src/core/hero-synergy.js";
import { isSavedGame, resumeChoices } from "../src/core/save.js";
import { useSkill } from "../src/core/skill-ai.js";
import { strikeCells } from "../src/core/boss-danger.js";
import { playerStats, rollLuckUp } from "../src/core/stats.js";
import { COMBAT, LUCK } from "../src/data/rules.js";
import { ITEMS } from "../src/data/items.js";
import { SPECIES } from "../src/data/monsters.js";
import { fromAscii } from "./helpers.js";

const near = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} / ${b}`);
const room = () => {
  const s = fromAscii(["######", "#@mM.#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  s.player.hp = s.monsters[0].hp = 9999;
  return s;
};

test("主人公: Lv 1 は運 3、Lv 10 は運 8。1 につき会心 1%・回避 1%", () => {
  const s = room();
  assert.equal(playerPower(s).luk, 3);
  s.player.level = 10;
  assert.equal(playerPower(s).luk, 8);
  near(critChance(s, s.player), 0.08);
  near(evadeChance(s, s.player), 0.08);
  assert.match(playerSheet(s).lines.join("\n"), /運 8[\s\S]*会心 8%　命中 99%　回避 8%/);
});

test("会心と回避に効く運は 30 まで。装備の効果はその上に足す", () => {
  const s = room();
  s.allies[0].level = 30;
  s.allies[0].scale = 20;
  near(critChance(s, s.allies[0]), 0.3);
  near(evadeChance(s, s.allies[0]), 0.3);
  s.allies[0].equipment.weapon = "thunderspear";
  near(critChance(s, s.allies[0]), 0.5);
});

test("幸運 5 個と運の装備で、Lv 20 の運が 90 になる。上限は 99 まで伸び、会心は 100%・回避は 90% で止まる（GD 170 章）", () => {
  const s = room();
  const p = s.player;
  p.level = 20;
  p.luckUp = 12; // レベルアップで伸びる分の平均
  p.equipment = { weapon: "dicedagger", armor: "tumblersuit", accessory: "starshard" };
  assert.equal(activeLuck(s, p), 30, "幸運がなければ 30 まで");
  p.passives = Array.from({ length: 5 }, () => "fortune");
  assert.equal(playerPower(s).luk, 90);
  near(critChance(s, p), 0.9);
  near(evadeChance(s, p), 0.9);
  p.luckUp = 999;
  assert.equal(activeLuck(s, p), LUCK.capMax);
  near(critChance(s, p), 0.99);
  near(evadeChance(s, p), LUCK.evadeMax);
  p.equipment.weapon = "nushiclaw";
  near(critChance(s, p), LUCK.critMax);
});

test("回避は攻める側の運の分だけ下がり、装備の分は下がらない", () => {
  const s = room();
  const [p, m] = [s.player, s.monsters[0]];
  p.level = 10;
  const [mine, foe] = [activeLuck(s, p), activeLuck(s, m)];
  assert.ok(mine > foe && foe > 0);
  near(evadeChance(s, p, m), (mine - foe) * LUCK.evade);
  assert.equal(evadeChance(s, m, p), 0);
  m.level = 30;
  p.equipment.armor = "mistrobe";
  near(evadeChance(s, p, m), 0.15);
});

test("味方は敵のスキルもかわす（付く効果も受けない）。敵はスキルをかわさず、予告攻撃は必ず当たる", () => {
  const s = room();
  s.player.equipment.armor = "lordmantle";
  s.player.passives = Array.from({ length: 5 }, () => "fortune");
  s.player.luckUp = 999;
  const always = () => ({ ...createRng(1), chance: (/** @type {number} */ p) => p > 0 });
  const skilled = copyState(s);
  skilled.monsters[0].skills = [{ id: "windblade", cd: 0 }];
  useSkill(skilled, always(), skilled.monsters[0], { slot: 0, targets: [skilled.player] }, true);
  assert.equal(skilled.player.hp, 9999);
  assert.ok(skilled.log.some((l) => l.startsWith("あなたはひらり")));
  const mine = copyState(s);
  mine.player.luckUp = -99;
  mine.player.skills = [{ id: "windblade", cd: 0 }];
  useSkill(mine, always(), mine.player, { slot: 0, targets: [mine.monsters[0]] }, false);
  assert.ok(mine.monsters[0].hp < 9999);
  strikeCells(s, always(), s.monsters[0], [{ x: s.player.x, y: s.player.y }], 1);
  assert.ok(s.player.hp < 9999);
});

test("幸運は 1 つ取ると次が出やすい。前の見切りの目・軽い身のこなしは、途中セーブを読むと幸運になる", () => {
  const p = room().player;
  assert.equal(offerWeight(p, "fortune"), 1);
  assert.equal(offerWeight({ ...p, passives: ["fortune"] }, "fortune"), 2);
  const game = createGame(3);
  const old = { ...game, player: { ...game.player, passives: ["keen", "might", "nimble", "keen", "keen", "nimble", "nimble"] }, levelChoice: { level: 0, options: ["keen", "nimble", "guard"].map((id) => ({ kind: /** @type {const} */ ("passive"), id })), pending: [] } };
  assert.ok(isSavedGame(old));
  resumeChoices(old);
  assert.deepEqual(old.player.passives, ["fortune", "might", "fortune", "fortune", "fortune", "fortune"]);
  assert.deepEqual(old.levelChoice.options.map((o) => o.id), ["fortune", "guard"]);
  assert.equal(isSavedGame({ ...game, player: { ...game.player, passives: ["toString"] } }), false);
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
      d.player.luckUp = seed % 2 ? 20 : -5; // 運は差し引きなので、上回るほうだけがかわす
      enemyAttack(d, createRng(seed), d.monsters[0], d.player);
      playerAttack(d, createRng(seed + 1000), 0);
      logs.push(...d.log);
    }
    return logs;
  };
  assert.ok(run(true).some((l) => /^(敵の)?モコリの会心/.test(l)));
  const plain = run(false);
  assert.ok(!plain.some((l) => /^(敵の)?モコリの会心/.test(l)));
  assert.ok(plain.some((l) => /^(敵の)?モコリはひらり/.test(l)));
  assert.ok(plain.some((l) => l.startsWith("あなたの会心")) && plain.some((l) => l.startsWith("あなたはひらり")));
});

test("どの種族も運を持つ（大ボスは 0）。運の装飾の説明は計算と合う", () => {
  for (const s of SPECIES) assert.ok(s.boss ? s.base.luk === 0 && s.growth.luk === 0 : s.base.luk > 0 && s.growth.luk > 0, s.id);
  const gear = ITEMS.filter((i) => i.bonus?.luk);
  assert.ok(gear.length >= 3);
  for (const i of gear) {
    const luk = i.bonus?.luk ?? 0;
    const sign = (/** @type {number} */ n) => (n < 0 ? `−${-n}` : `+${n}`);
    assert.ok(i.description.includes(`会心と回避 ${sign(luk * LUCK.crit * 100)}%、命中 ${sign(luk * LUCK.hit * 100)}%`), i.id);
    const s = room();
    const before = allyPower(s.allies[0]).luk;
    s.allies[0].equipment[/** @type {"weapon" | "armor" | "accessory"} */ (i.slot)] = i.id;
    assert.equal(allyPower(s.allies[0]).luk, before + luk);
  }
});

test("命中率は運で 100% まで上がり、運の差が大きければかわされない（GD 60・170 章）", () => {
  assert.equal(LUCK.crit, LUCK.evade, "装備の説明は会心と回避をまとめて書いている");
  const s = room();
  near(hitChance(s, s.player), COMBAT.hitRate + 3 * LUCK.hit);
  s.player.luckUp = 999;
  near(hitChance(s, s.player), COMBAT.hitRate + LUCK.hitMax);
  const rng = createRng(1);
  const m = s.monsters[0];
  assert.ok(evadeChance(s, m) > 0);
  for (let i = 0; i < 500; i++) assert.equal(rollEvade(s, rng, m, s.player), false, "運がとても高ければかわされない");
  const misses = (/** @type {number} */ luckUp) => {
    let n = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const d = copyState({ ...s, player: { ...s.player, luckUp } });
      playerAttack(d, createRng(seed), 0);
      if (d.events.some((e) => e.kind === "attack" && !e.hit)) n += 1;
    }
    return n;
  };
  assert.ok(misses(0) > 5);
  assert.equal(misses(999), 0);
});

test("レベルアップの運の伸びは毎回ちがい、0〜3 の幅になる。HP などの伸びは変わらない（GD 60 章）", () => {
  near(LUCK.growth.reduce((sum, g) => sum + g.rate, 0), 1);
  const rng = createRng(5);
  const n = 4000;
  const rolls = Array.from({ length: n }, () => rollLuckUp(rng));
  for (const g of LUCK.growth) assert.ok(Math.abs(rolls.filter((r) => r === g.up).length / n - g.rate) < 0.03, String(g.up));
  const gains = new Set();
  const finals = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const s = room();
    gainExp(s, createRng(seed), 800);
    const { hp, atk, def, spd } = playerPower(s);
    const base = playerStats(s.player.level);
    assert.deepEqual([hp, atk, def, spd], [base.hp, base.atk, base.def, base.spd]);
    assert.equal(playerPower(s).luk, base.luk + (s.player.luckUp ?? 0));
    for (const e of s.events) if (e.kind === "levelUp") gains.add(e.after.luk - e.before.luk);
    finals.add(playerPower(s).luk);
  }
  assert.deepEqual([...gains].sort(), [0, 1, 2, 3]);
  assert.ok(finals.size > 5, "冒険ごとにちがう");
});

test("仲間も運が伸び、途中セーブに残る。敵は伸びない", () => {
  const ups = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = room();
    const ally = s.allies[0];
    const before = monsterStats(ally);
    allyGainExp(s, createRng(seed), ally, 8);
    ups.add(monsterStats(ally).luk - before.luk);
    assert.equal(s.monsters[0].luckUp, undefined);
  }
  assert.ok(ups.size >= 3, [...ups].join());
  const game = createGame(3);
  assert.ok(isSavedGame({ ...game, player: { ...game.player, luckUp: 4 } }));
  assert.equal(isSavedGame({ ...game, player: { ...game.player, luckUp: "x" } }), false);
});
