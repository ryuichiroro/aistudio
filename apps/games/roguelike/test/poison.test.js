// 毒のダメージの見せ方（GD 121 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { unitPower } from "../src/core/effective.js";
import { createRng } from "@kit/rng";
import { poisonLoss, tickPoison } from "../src/core/poison.js";
import { addAilment, canEnvenom, venomsOf } from "../src/core/skills.js";
import { chooseSkill } from "../src/core/skill-ai.js";
import { createBoss, monsterStats } from "../src/core/monster.js";
import { SKILL_RULES } from "../src/data/skills.js";
import { effectChip, effectTip, unitEffects } from "../src/ui/effects.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { fromAscii } from "./helpers.js";

const scene = () => fromAscii(["#######", "#@...m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
/** @param {ReturnType<typeof scene>} s */
const tick = (s) => tickPoison(s, createRng(1));

test("毒のダメージは、減った量と残りターンを出来事と 1 行のログに残す", () => {
  const s = scene();
  s.player.ail.poison = 2;
  s.monsters[0].ail.poison = 1;
  const before = [s.player.hp, s.monsters[0].hp];
  const lines = s.log.length;
  tick(s);
  const venoms = s.events.flatMap((e) => (e.kind === "venom" ? [e] : []));
  assert.deepEqual(venoms.map((e) => e.unit), [s.monsters[0].id, "player"]);
  assert.deepEqual(venoms.map((e) => e.amount), [before[1] - s.monsters[0].hp, before[0] - s.player.hp]);
  assert.equal(s.log.length, lines + 1);
  assert.match(String(s.log.at(-1)), /毒のダメージ: .*に \d+（毒が消えた）、.*に \d+（あと 1 ターン）/);
});

test("見えない敵の分は出さない", () => {
  const s = fromAscii(["#######", "#@.#.m#", "#######"], { rooms: [] });
  s.monsters[0].ail.poison = 3;
  const hp = s.monsters[0].hp;
  tick(s);
  assert.ok(s.monsters[0].hp < hp, "見えなくても減る");
  assert.deepEqual(s.events.flatMap((e) => (e.kind === "venom" ? [[e.unit, e.amount]] : [])), []);
});

test("状態の説明の量は、実際に減る量と同じ。数字はほかの演出のあとに、全員いっしょに出す", () => {
  const s = scene();
  s.player.ail.poison = 3;
  const e = unitEffects(s, s.player).find((x) => x.id === "poison");
  assert.ok(e);
  const hp = s.player.hp;
  tick(s);
  const loss = hp - s.player.hp;
  assert.equal(e.amount, loss);
  assert.ok(effectChip(e).includes(`−${loss}`) && effectTip(e).includes(`毎ターン ${loss} のダメージ`));
  const at = { x: 1, y: 1 };
  const times = eventTimes([{ kind: "heal", unit: "player", amount: 1 }, { kind: "venom", at, unit: "player", amount: 2 }, { kind: "venom", at, unit: 5, amount: 2 }]);
  assert.ok(times[1].start > times[0].hit);
  assert.equal(times[1].start, times[2].start);
});

test("毒の量は最大 HP で決まり、今の HP が少なくても同じ", () => {
  const loss = (/** @type {number} */ rate) => {
    const s = scene();
    s.player.level = 10;
    const max = unitPower(s, s.player).hp;
    s.player.hp = Math.floor(max * rate);
    s.player.ail.poison = 2;
    const hp = s.player.hp;
    tick(s);
    return [hp - s.player.hp, Math.round(max * 0.08)];
  };
  for (const rate of [1, 0.5, 0.25]) { const [got, want] = loss(rate); assert.equal(got, want, `${rate}`); }
});

test("毒の 1 ターンの減りは、ふつうの敵 10%・主人公と仲間 8%・中ボス 6%。最低 2（GD 118 章）", () => {
  const s = scene();
  const m = s.monsters[0];
  m.hpRate = 20;
  m.ail.poison = 1;
  assert.equal(poisonLoss(s, m), Math.round(monsterStats(m).hp * 0.1));
  m.home = { x: 5, y: 1 };
  assert.equal(poisonLoss(s, m), Math.round(monsterStats(m).hp * 0.06));
  m.home = null;
  m.hpRate = 0.1;
  assert.equal(poisonLoss(s, m), 2);
});

test("毒で HP が尽きると倒れる。敵なら倒した数と経験値が増え、主人公なら力尽き、仲間なら離脱する（GD 122 章）", () => {
  const s = scene();
  Object.assign(s.monsters[0], { hp: 1 });
  s.monsters[0].ail.poison = 3;
  tick(s);
  assert.deepEqual([s.monsters.length, s.kills, s.status], [0, 1, "playing"]);
  assert.ok(s.player.exp > 0 || s.player.level > 1);
  const kinds = s.events.map((e) => e.kind);
  assert.ok(kinds.indexOf("venom") < kinds.indexOf("defeat"));
  const times = eventTimes(s.events);
  assert.ok(times[kinds.indexOf("defeat")].start >= times[kinds.indexOf("venom")].start, "倒れるのは数字のあと");

  const p = scene();
  p.player.hp = 1;
  p.player.ail.poison = 1;
  tick(p);
  assert.deepEqual([p.status, p.player.hp], ["dead", 0]);

  const lamp = scene();
  lamp.inventory = ["lifelamp"];
  lamp.player.hp = 1;
  lamp.player.ail.poison = 1;
  tick(lamp);
  assert.ok(lamp.status === "playing" && lamp.player.hp > 1, "命つなぎの灯は毒でも効く");
});

test("毒の減りは大ボスだけ少ない（GD 166 章）", () => {
  const s = scene();
  const boss = createBoss({ id: 60, species: "ooguro", x: 4, y: 1 });
  s.monsters = [boss];
  boss.ail.poison = 3;
  const { strong, boss: rate } = SKILL_RULES.poison;
  assert.ok(rate < strong);
  assert.equal(poisonLoss(s, boss), Math.round(monsterStats(boss).hp * rate));
});

test("大ボスの関門は毒でも飛ばせず、守りが固まっている間は HP 1 で止まる", () => {
  const s = scene();
  const boss = createBoss({ id: 60, species: "ooguro", x: 4, y: 1 });
  s.monsters = [boss];
  boss.hp = 2;
  boss.ail.poison = 3;
  boss.locked = true;
  tick(s);
  assert.deepEqual([boss.hp, s.status], [1, "playing"]);
  delete boss.locked;
  boss.gate = 0;
  tick(s);
  assert.equal(s.status, "playing");
  assert.ok(boss.hp > 1 && s.monsters.includes(boss), "最初の関門で止まる");
});

test("ちがう技の毒は重なって、2 つ目からは半分ずつ増える。同じ技は残りターンが延びるだけ。3 つまで（GD 123・163 章）", () => {
  const s = scene();
  const p = s.player;
  p.level = 10;
  p.hp = unitPower(s, p).hp;
  addAilment(p, "poison", 5, "venom");
  const one = poisonLoss(s, p);
  addAilment(p, "poison", 3, "venom");
  assert.deepEqual([poisonLoss(s, p), p.ail.poison], [one, 5], "同じ技では増えず、縮まない");
  addAilment(p, "poison", 2, "cursemark");
  const two = Math.round(one * 1.5);
  assert.equal(poisonLoss(s, p), two);
  const saved = JSON.parse(JSON.stringify(s));
  assert.deepEqual(saved.player.ail, p.ail, "保存できる形");
  const losses = [0, 0, 0].map(() => { const hp = p.hp; tick(s); return hp - p.hp; });
  assert.deepEqual(losses, [two, two, one], "短いほうが先に消える");
  assert.match(s.log.join("\n"), /〔毒 ×2〕/);
  assert.ok(!canEnvenom(p.ail, "venom") && canEnvenom(p.ail, "cursemark"));
  for (const id of ["a", "b", "c"]) addAilment(p, "poison", 9, id);
  assert.equal(venomsOf(p.ail).length, 3);
  assert.equal(poisonLoss(s, p), one * 2);
  assert.ok(!canEnvenom(p.ail, "d"));
  p.ail.poison = 0;
  assert.equal(poisonLoss(s, p), 0);
});

test("敵は、相手がほかの技の毒でも自分の毒の技を使い、同じ技の毒なら使わない", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  const m = s.monsters[0];
  m.skills = [{ id: "venom", cd: 0 }];
  addAilment(s.player, "poison", 5, "cursemark");
  assert.ok(chooseSkill(s, m, [s.player], s.monsters));
  addAilment(s.player, "poison", 5, "venom");
  assert.equal(chooseSkill(s, m, [s.player], s.monsters), null);
});
