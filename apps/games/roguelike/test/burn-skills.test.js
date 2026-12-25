// 炎上を使う技とパッシブ（GD 262 章）: 焔突き・爆炎・あおぎ火・燃え広がりと、自動プレイの爆炎の使いどころ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { blastSkill } from "../scripts/bot-burn.js";
import { damageEnemy } from "../src/core/actions.js";
import { heroOpening, offerWeight, pairsFor } from "../src/core/hero-synergy.js";
import { rollOptions } from "../src/core/level-choice.js";
import { tickBurn } from "../src/core/poison.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { canAil, chooseSkill, useSkill } from "../src/core/skill-ai.js";
import { strikeWith } from "../src/core/skill-strike.js";
import { addAilment, burnStage } from "../src/core/skills.js";
import { BURN } from "../src/data/burn.js";
import { SYNERGY_RULES } from "../src/data/hero-synergy.js";
import { PASSIVE_FINDS, passiveById } from "../src/data/passives.js";
import { SKILL_BRIEFS } from "../src/data/pick-text.js";
import { HERO_SKILLS, LEARNSETS, skillById } from "../src/data/skills.js";
import { skillFacts } from "../src/ui/play-text.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/skill-ai.js").Unit} Unit */

/** @param {string[]} rows @param {string[]} [passives] */
function field(rows, passives = []) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.player.passives = passives;
  for (const m of s.monsters) { m.hpRate = 1000; m.hp = 5000; }
  return s;
}
const ROW = ["#######", "#@mm.m#", "#######"];
/** 必ず当たり、会心と回避は出ない乱数 */
const sure = () => ({ ...createRng(1), chance: (/** @type {number} */ p) => p > 0.5 });
const never = () => ({ ...createRng(1), chance: () => false });
/** @param {Unit} u @param {number} stage */
const ignite = (u, stage) => { for (let i = 0; i < stage; i++) addAilment(u, "burn", 0, "sparks"); };
/** @param {GameState} s @param {string} id @param {import("@kit/rng").Rng} [rng] */
const hit = (s, id, rng = sure()) => strikeWith(s, rng, s.player, s.monsters[0], skillById(id), false);
/** @param {GameState} s */
const stages = (s) => s.monsters.map(burnStage);

test("焔突きは 1 回で +2、続けて当てても +3 で止まる", () => {
  const s = field(ROW);
  hit(s, "flamethrust");
  assert.deepEqual([burnStage(s.monsters[0]), s.monsters[0].ail.burn], [2, BURN.turns]);
  hit(s, "flamethrust");
  assert.equal(burnStage(s.monsters[0]), BURN.max);
});

test("爆炎は打つ前の段階で威力が決まり、受けるダメージの増加も働く。当たると炎上が消え、隣だけ +1", () => {
  const { power = 0, detonate } = skillById("detonate");
  assert.ok(detonate);
  /** @param {number} stage @param {import("@kit/rng").Rng} [rng] */
  const blast = (stage, rng) => {
    const s = field(ROW);
    s.boost = { rate: 1000, turns: 9 }; // 防御の分を無視できるほど強くして、倍率だけを比べる
    s.monsters[0].hp = 1e7;
    ignite(s.monsters[0], stage);
    hit(s, "detonate", rng);
    return { s, damage: 1e7 - s.monsters[0].hp };
  };
  const base = blast(0);
  assert.deepEqual(stages(base.s), [0, 0, 0], "燃えていなければ広がらない");
  for (const stage of [1, 2, 3]) {
    const { s, damage } = blast(stage);
    const want = (1 + detonate.rate * stage) * (1 + BURN.hurt[stage - 1]);
    assert.ok(Math.abs(damage / base.damage - want) < 0.03 * want, `${stage}: ${damage / base.damage} ≠ ${want}`);
    assert.deepEqual(stages(s), [0, 1, 0]);
    assert.ok(!("burn" in s.monsters[0].ail));
    assert.deepEqual(stages(blast(stage, never()).s), [stage, 0, 0], "外れたら残る");
  }
  assert.ok(power > 0);
});

test("爆炎で倒しても隣が +1 になり、燃え広がりがあっても同じ敵に 2 回つかない", () => {
  const s = field(ROW, ["wildfire"]);
  ignite(s.monsters[0], 3);
  s.monsters[0].hp = 1;
  hit(s, "detonate");
  assert.deepEqual(stages(s), [1, 0]);
});

test("あおぎ火は燃えている相手だけ。+3 を超えず、段階 3 は残りが少ないときだけ使う。敵も同じ決まり", () => {
  const skill = skillById("fanflame");
  const s = field(ROW);
  const [m] = s.monsters;
  const ally = { ...s.player };
  ally.skills = [{ id: "fanflame", cd: 0 }];
  const choose = () => chooseSkill(s, ally, s.monsters, [ally]);
  const fan = () => useSkill(s, sure(), s.player, { slot: 0, targets: [m] }, false);
  s.player.skills = [{ id: "fanflame", cd: 0 }];
  assert.equal(choose(), null);
  fan();
  assert.equal(burnStage(m), 0);
  ignite(m, 1);
  assert.deepEqual(choose()?.targets, [m]);
  for (const want of [2, 3, 3]) { fan(); assert.equal(burnStage(m), want); }
  assert.equal(canAil(m, skill), false);
  m.ail.burn = BURN.stokeAt;
  assert.equal(canAil(m, skill), true);
  m.ail.burn = BURN.stokeAt + 1;
  assert.equal(canAil(m, skill), false);
  const foe = s.monsters[1];
  foe.skills = [{ id: "fanflame", cd: 0 }];
  s.player.ail = { sleep: 0, poison: 0, bind: 0 };
  assert.equal(chooseSkill(s, foe, [s.player], [foe]), null);
  ignite(s.player, 1);
  assert.deepEqual(chooseSkill(s, foe, [s.player], [foe])?.targets, [s.player]);
});

test("燃え広がり: 主人公の攻撃か炎上で倒した炎上の敵からだけ、隣へ +1。最後のターンに倒れても広がる", () => {
  /** @param {string[]} passives @param {number} stage */
  const dead = (passives, stage) => { const s = field(ROW, passives); ignite(s.monsters[0], stage); s.monsters[0].hp = 1; return s; };
  /** @param {GameState} s @param {object} [killer] */
  const kill = (s, killer = s.player) => { damageEnemy(s, createRng(1), s.monsters[0], 5, /** @type {any} */ (killer)); return stages(s); };
  assert.deepEqual(kill(dead(["wildfire"], 2)), [1, 0]);
  assert.deepEqual(kill(dead([], 2)), [0, 0]);
  assert.deepEqual(kill(dead(["wildfire"], 0)), [0, 0]);
  const other = dead(["wildfire"], 2);
  assert.deepEqual(kill(other, { ...other.monsters[2], equipment: {} }), [0, 0], "仲間が倒したとき");
  const tick = dead(["wildfire"], 1);
  tick.monsters[0].ail.burn = 1;
  tickBurn(tick, createRng(1));
  assert.deepEqual(stages(tick), [1, 0]);
});

test("燃え広がり: 同じターンに 2 体倒しても、間の敵は 1 回だけ", () => {
  const s = field(["#######", "#@mmm.#", "#######"], ["wildfire"]);
  const [a, b, c] = s.monsters;
  for (const m of [a, c]) { ignite(m, 1); m.hp = 1; }
  for (const m of [a, c]) damageEnemy(s, createRng(1), m, 5, s.player);
  assert.equal(burnStage(b), 1);
  assert.equal(b.litTurn, s.turn);
});

test("相性と候補: 焔突きが炎上を作り、爆炎と燃え広がりが活かす。燃え広がりは作る技を持つまで出ない", () => {
  const s = field(ROW);
  const seen = () => Array.from({ length: 400 }, (_, seed) => rollOptions(s, createRng(seed + 1), PASSIVE_FINDS.level)).some((o) => o.some((x) => x.id === "wildfire"));
  s.player.skills = [{ id: "detonate", cd: 0 }];
  assert.equal(seen(), false);
  s.player.skills = [{ id: "flamethrust", cd: 0 }];
  assert.equal(seen(), true);
  assert.equal(offerWeight(s.player, "wildfire"), SYNERGY_RULES.weight);
  assert.deepEqual(pairsFor(s.player, "detonate"), ["焔突き"]);
  assert.equal(heroOpening(s, s.monsters[0], skillById("detonate")), null);
  ignite(s.monsters[0], 1);
  assert.equal(heroOpening(s, s.monsters[0], skillById("detonate")), "synergy");
  const level = (/** @type {string} */ id) => HERO_SKILLS.learn.find((l) => l.id === id)?.level;
  assert.deepEqual([level("flamethrust"), level("detonate"), level("fanflame")], [3, 5, undefined]);
  const who = Object.entries(LEARNSETS).filter(([, l]) => l.learn.some((k) => k.id === "fanflame" && k.level === 4)).map(([id]) => id);
  assert.deepEqual(who.sort(), ["chouchinbo", "kanterama", "tomoshimushi"]);
});

test("説明文の数字と、効き目の数値が一致する", () => {
  const [thrust, blast, fan] = ["flamethrust", "detonate", "fanflame"].map(skillById);
  assert.ok(thrust.desc.includes(`攻撃 ×${thrust.power?.toFixed(1)}`) && thrust.desc.includes(`炎上 +${thrust.burnUp}`));
  assert.ok(SKILL_BRIEFS.flamethrust.includes(`炎上 +${thrust.burnUp}`));
  assert.equal(thrust.steady, true);
  assert.ok(blast.desc.includes(`攻撃 ×${blast.power?.toFixed(1)}`));
  assert.ok(blast.desc.includes(`威力 +${Math.round((blast.detonate?.rate ?? 0) * 100)}%`) && blast.desc.includes(`炎上 +${blast.detonate?.spread}`));
  assert.ok(fan.desc.includes(`${fan.range} マス以内`) && fan.desc.includes("炎上 +1"));
  assert.ok(skillFacts("fanflame", false).lines.join().includes("炎上 +1"));
  assert.ok(passiveById("wildfire").desc.includes(`炎上 +${SYNERGY_RULES.wildfireUp}`));
});

test("自動プレイの爆炎は、相手が +3 のときか、倒せるときだけ", () => {
  const s = field(ROW);
  s.player.skills = [{ id: "detonate", cd: 0 }];
  ignite(s.monsters[0], 2);
  assert.equal(blastSkill(s), null);
  ignite(s.monsters[0], 1);
  assert.deepEqual(blastSkill(s), { type: "skill", slot: 0, dir: "e" });
  s.monsters[0].ail = { sleep: 0, poison: 0, bind: 0 };
  s.monsters[0].hp = 1;
  assert.ok(blastSkill(s));
});

test("新しい技・パッシブ・燃え移りの印の有無にかかわらず、途中セーブが読め、続けられる", () => {
  const old = settle(createGame(1));
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(old))));
  const now = structuredClone(old);
  now.player.skills = [{ id: "flamethrust", cd: 3 }, { id: "detonate", cd: 0 }];
  now.player.passives = ["wildfire"];
  ignite(now.monsters[0], 2);
  now.monsters[0].litTurn = now.turn;
  const back = JSON.parse(JSON.stringify(now));
  assert.ok(isSavedGame(back));
  assert.deepEqual(reduce(back, { type: "wait" }), reduce(now, { type: "wait" }));
});
