// 単体で使うパッシブの改修（GD 265 章）: 背水、癒やしの高ぶりの仲間への効果、3 個そろえた腕力と体力。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack, enemyAttack } from "../src/core/actions.js";
import { strikeCells } from "../src/core/boss-danger.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { afterStrike, critChance, partyDamage } from "../src/core/gear-effects.js";
import { useItem } from "../src/core/items.js";
import { harvest, leechHeal } from "../src/core/passive-effects.js";
import { tickBurn, tickPoison } from "../src/core/poison.js";
import { reduce } from "../src/core/reduce.js";
import { tickArts } from "../src/core/hero-arts.js";
import { useSkill } from "../src/core/skill-ai.js";
import { regenerate, tickSurvival } from "../src/core/survival.js";
import { SYNERGY_RULES } from "../src/data/hero-synergy.js";
import { passiveById } from "../src/data/passives.js";
import { PASSIVE_BRIEFS, PASSIVE_LAST_BRIEFS } from "../src/data/pick-text.js";
import { effectBriefs, unitEffects } from "../src/ui/effects.js";
import { pickModel } from "../src/ui/pick-card.js";
import { passiveRows } from "../src/ui/sheet-text.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const times = (/** @type {string} */ id, /** @type {number} */ n) => /** @type {string[]} */ (Array(n).fill(id));
const pct = (/** @type {number} */ n) => `${Math.round(n * 1000) / 10}%`;
/** @param {string[]} [passives] @param {string[]} [skills] */
function field(passives = [], skills = []) {
  const s = fromAscii(["#######", "#M@m..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  Object.assign(s.player, { level: 28, passives, skills: skills.map((id) => ({ id, cd: 0 })) });
  s.player.allot = undefined;
  s.player.hp = playerPower(s).hp;
  Object.assign(s.monsters[0], { level: 30, hp: 9999, skills: [] });
  return s;
}
/** 必ず当たり、会心もかわしも出ない乱数 */
const sure = () => /** @type {any} */ ({ ...createRng(1), float: () => 0.5, chance: (/** @type {number} */ p) => p > 0.8 });
const flat = (/** @type {GameState} */ s) => { s.player.hp = Math.floor(playerPower(s).hp / 2); return s; };

test("背水: HP が半分ちょうどまで、受ける通常の攻撃・技・予告した攻撃が 1 個につき −10%。半分より上と毒・炎上は変わらない", () => {
  /** @type {[string, (s: GameState) => void][]} */
  const hits = [
    ["通常の攻撃", (s) => enemyAttack(s, sure(), s.monsters[0], s.player)],
    ["技", (s) => { s.monsters[0].skills = [{ id: "rockbreak", cd: 0 }]; useSkill(s, sure(), s.monsters[0], { slot: 0, targets: [s.player] }, true); }],
    ["予告", (s) => strikeCells(s, sure(), s.monsters[0], [{ x: s.player.x, y: s.player.y }], 1)],
  ];
  const lost = (/** @type {number} */ n, /** @type {number} */ over, /** @type {(s: GameState) => void} */ hit) => {
    const s = field(times("brink", n));
    s.player.buff = { atk: 1, def: 0.1, turns: 9 };
    const max = playerPower(s).hp;
    s.player.hp = Math.floor(max / 2) + over;
    const before = s.player.hp;
    s.monsters[0].level = 24;
    hit(s);
    return before - s.player.hp;
  };
  for (const [why, hit] of hits) {
    const base = lost(0, 0, hit);
    assert.ok(base >= 10, `${why} ${base}`);
    for (const n of [1, 2]) assert.ok(Math.abs(lost(n, 0, hit) - base * (1 - 0.1 * n)) <= 1 && lost(n, 0, hit) < base, `${why} ${n} 個 ${lost(n, 0, hit)} / ${base}`);
    assert.equal(lost(2, 1, hit), lost(0, 1, hit), `${why} 半分より上`);
  }
  const ail = (/** @type {number} */ n) => { const s = flat(field(times("brink", n))); s.player.ail.poison = 5; s.player.ail.burn = 5; s.player.ail.burnStage = 2; const hp = s.player.hp; tickPoison(s, sure()); tickBurn(s, sure()); return hp - s.player.hp; };
  assert.ok(ail(0) > 0);
  assert.equal(ail(2), ail(0), "毒と炎上");
});

test("背水: 半分以下なら回復攻撃が 1.5 倍（数によらない）。半分より上と、背水がないときは変わらない。与えるダメージは +20% ずつ", () => {
  const healed = (/** @type {string[]} */ passives, over = 0) => {
    const s = field(passives);
    s.player.hp = Math.floor(playerPower(s).hp / 2) + over;
    const before = s.player.hp;
    leechHeal(s, s.player, 100, 9999);
    return s.player.hp - before;
  };
  assert.deepEqual([healed(["leech"]), healed(["leech", "brink"]), healed(["leech", "brink", "brink"]), healed(["leech", "brink"], 1)], [15, 22, 22, 15]);
  const rate = (/** @type {number} */ n, over = 0) => { const s = field(times("brink", n)); s.player.hp = Math.floor(playerPower(s).hp / 2) + over; return partyDamage(s, sure(), s.player, s.monsters[0], 10000); };
  assert.deepEqual([rate(1), rate(2), rate(2, 1)].map((d) => Math.round((d / rate(0)) * 100)), [120, 140, 100]);
});

test("癒やしの高ぶり: 主人公の回復の技を受けた仲間の、次の攻撃 1 回だけが強くなる。外れても使い切り、重ねがけはしない", () => {
  for (const id of ["soothe", "kinship", "purebreeze"]) for (const n of [0, 1, 2]) {
    const s = field(times("fervor", n), [id]);
    s.monsters = [];
    const next = reduce(s, { type: "skill", slot: 0, target: s.allies[0].id });
    assert.equal(next.allies[0].spurUp, n === 0 ? undefined : 0.2 * n, `${id} ${n} 個（HP が満タン）`);
    const again = reduce({ ...next, player: { ...next.player, skills: [{ id, cd: 0 }] } }, { type: "skill", slot: 0, target: s.allies[0].id });
    assert.equal(again.allies[0].spurUp, next.allies[0].spurUp, "重ねがけしない");
  }
  const s = field(["fervor"]);
  const [a] = s.allies;
  const damage = () => partyDamage(s, sure(), a, s.monsters[0], 1000);
  const base = damage();
  a.spurUp = 0.2;
  assert.equal(damage(), Math.floor(base * 1.2));
  a.galeUp = 0.25;
  assert.equal(damage(), Math.floor(base * 1.5), "風の交代とは掛け算");
  assert.ok(effectBriefs(s, a).some((l) => l.startsWith("高ぶり") && l.includes("+20%")));
  for (const hit of [true, false]) {
    a.spurUp = 0.2;
    allyAttack(s, { ...sure(), chance: () => hit }, a, 0);
    assert.equal(a.spurUp, undefined, hit ? "当たり" : "外れ");
  }
  a.spurUp = 0.2;
  a.skills = [{ id: "rockbreak", cd: 0 }];
  useSkill(s, sure(), a, { slot: 0, targets: [s.monsters[0]] }, false);
  assert.equal(a.spurUp, undefined, "攻撃の技");
  const self = field(["fervor"], ["soothe"]);
  self.monsters = [];
  assert.equal(reduce(self, { type: "skill", slot: 0, target: "player" }).allies[0].spurUp, undefined, "受けていない仲間");
  Object.assign(self, { hero: "B", encore: { until: self.turn + 1 } });
  self.player.art = "leafbreath";
  const breath = reduce(self, { type: "art" });
  assert.ok(breath.breath && breath.player.flow?.fervor);
  assert.equal(breath.allies[0].spurUp, undefined, "若葉の息吹");
});

test("腕力: 3 個で主人公の会心率 +5%。2 個では働かず、仲間には付かない", () => {
  const crit = (/** @type {number} */ n) => { const s = field(times("might", n)); return [critChance(s, s.player), critChance(s, s.allies[0])]; };
  assert.deepEqual(crit(2), crit(0));
  assert.ok(Math.abs(crit(3)[0] - crit(0)[0] - 0.05) < 1e-9);
  assert.equal(crit(3)[1], crit(0)[1]);
});

test("体力: 3 個で主人公が受ける回復 +20%。早い治りとは掛け算。自然回復・食べ物・全回復は対象外", () => {
  /** @param {string[]} passives @param {(s: GameState) => void} heal */
  const got = (passives, heal) => {
    const s = field(passives);
    s.player.hp = 1;
    s.allies[0].level = 28;
    s.allies[0].hp = 1;
    heal(s);
    return s.player.hp - 1;
  };
  const max = (/** @type {number} */ n) => playerPower(field(times("vigor", n))).hp;
  const skill = (/** @type {string} */ id) => (/** @type {GameState} */ s) => { const [hero, all] = [s.player, s.monsters]; hero.skills = [{ id, cd: 0 }]; s.monsters = []; const e = reduce(s, { type: "skill", slot: 0, target: "player" }).events.find((o) => o.kind === "heal" && o.unit === "player"); s.monsters = all; hero.hp += e?.kind === "heal" ? e.amount : 0; };
  const item = (/** @type {string} */ id) => (/** @type {GameState} */ s) => { s.inventory = [id]; delete s.counts; useItem(s, createRng(1), 0); };
  /** 体力の数を変えたときの、受ける量の倍率（最大 HP の割合で回復するものは rate を渡す） @param {string} why @param {(s: GameState) => void} heal @param {(max: number) => number} base @param {boolean} [counts] */
  const check = (why, heal, base, counts = true) => { for (const n of [2, 3]) assert.equal(got(times("vigor", n), heal), Math.floor(base(max(n)) * (n === 3 && counts ? 1.2 : 1) + 1e-9), `${why} ${n} 個`); };
  check("いやしの息", skill("soothe"), (m) => m * 0.35);
  check("絆の灯", skill("kinship"), (m) => m * 0.2);
  check("仲間の技", (s) => { s.allies[0].skills = [{ id: "soothe", cd: 0 }]; useSkill(s, sure(), s.allies[0], { slot: 0, targets: [s.player] }, false); }, (m) => m * 0.35);
  check("薬草", item("herb"), () => 30);
  check("分かち薬", item("tonic"), () => 50);
  check("若葉の息吹", (s) => { s.breath = { turns: 1, rate: 0.2 }; tickArts(s); }, (m) => m * 0.2);
  check("回復攻撃", (s) => { s.player.passives?.push("leech"); leechHeal(s, s.player, 100, 9999); }, () => 15);
  check("勝ちどき", (s) => { s.player.passives?.push("harvest"); harvest(s, s.player); }, (m) => m * 0.05);
  check("装備の吸収", (s) => { s.player.equipment.weapon = "fangknife"; const hp = s.player.hp; afterStrike(s, sure(), s.player, 9999, "", s.monsters[0], 100); assert.ok(s.player.hp > hp); }, () => got([], (s) => { s.player.equipment.weapon = "fangknife"; afterStrike(s, sure(), s.player, 9999, "", s.monsters[0], 100); }));
  check("食べ物", item("honeycake"), () => got([], item("honeycake")), false);
  for (const n of [2, 3]) assert.equal(got(times("vigor", n), item("fruit")), max(n) - 1, "全回復");
  const slow = (/** @type {number} */ n) => { const s = field(times("vigor", n)); s.player.hp = 1; s.player.satiety = 80; const unit = { hp: 1, regen: 0 }; for (let i = 0; i < 30; i++) { tickSurvival(s, []); regenerate(unit, playerPower(s).hp); } return [s.player.hp, unit.hp]; };
  for (const n of [2, 3]) assert.equal(slow(n)[0], slow(n)[1], "自然回復");
  assert.equal(got([...times("vigor", 3), "recovery"], item("herb")), Math.floor(30 * 1.15 * 1.2 + 1e-9));
  const s = field(times("vigor", 3), ["kinship"]);
  s.monsters = [];
  s.allies[0].hp = 1;
  const e = reduce(s, { type: "skill", slot: 0 }).events.find((o) => o.kind === "heal" && o.unit === s.allies[0].id);
  assert.equal(e?.kind === "heal" && e.amount, Math.min(allyPower(s.allies[0]).hp - 1, Math.floor(allyPower(s.allies[0]).hp * 0.2)), "仲間が受ける分は変わらない");
  s.breath = { turns: 2, rate: 0.2 };
  assert.deepEqual([s.player, s.allies[0]].map((u) => Math.round((unitEffects(s, u).find((x) => x.id === "breath")?.amount ?? 0) * 100)), [24, 20], "札");
});

test("説明の数字は、効き目の数値と同じ。2 個のときは次でそろうと分かり、表には、そろったあとだけ出る", () => {
  for (const id of ["might", "vigor"]) {
    const p = passiveById(id);
    const full = `+${pct(p.full ?? 0)}`;
    for (const text of [p.desc, PASSIVE_BRIEFS[id]]) assert.ok(text.includes(`${p.max} 個で`) && text.includes(full) && text.includes(pct(p.amount)), text);
    const brief = (/** @type {number} */ n) => pickModel({ skills: [], passives: times(id, n) }, { kind: "passive", id }).brief;
    assert.deepEqual([brief(0), brief(1), brief(2)], [PASSIVE_BRIEFS[id], PASSIVE_BRIEFS[id], PASSIVE_LAST_BRIEFS[id]]);
    assert.ok(brief(2).includes("次でそろ") && brief(2).includes(full));
    assert.deepEqual([1, 2, 3].map((n) => passiveRows(times(id, n))[0].total.endsWith(` ${full}`)), [false, false, true]);
  }
  for (const id of ["brink", "fervor"]) {
    const p = passiveById(id);
    for (const text of [p.desc, PASSIVE_BRIEFS[id]]) for (const n of [p.amount, p.side ?? 0]) assert.ok(text.includes(pct(n)), text);
    assert.ok(passiveRows(times(id, 2))[0].total.includes(pct((p.side ?? 0) * 2)));
  }
  assert.ok(passiveById("brink").desc.includes(`${SYNERGY_RULES.brinkLeech} 倍`));
});
