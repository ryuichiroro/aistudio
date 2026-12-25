// 状態異常「炎上」（GD 262 章）と、中ボス・大ボスへの状態異常のターン数。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { causeText } from "../src/core/ally-danger.js";
import { unitPower } from "../src/core/effective.js";
import { partyDamage } from "../src/core/gear-effects.js";
import { heroOpening, pairsFor } from "../src/core/hero-synergy.js";
import { createBoss } from "../src/core/monster.js";
import { ailGuardRate, ailHuntRate } from "../src/core/passive-effects.js";
import { burnLoss, poisonLoss, tickBurn, tickPoison } from "../src/core/poison.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { useSkill } from "../src/core/skill-ai.js";
import { ailTurns, strikeWith } from "../src/core/skill-strike.js";
import { addAilment, burnStage, isAiling } from "../src/core/skills.js";
import { BURN } from "../src/data/burn.js";
import { COLOR } from "@kit/styles";
import { EFFECTS } from "../src/data/effects.js";
import { FX_COLORS } from "../src/data/fx.js";
import { heroDesc } from "../src/data/hero-synergy.js";
import { COMBO } from "../src/data/rules.js";
import { skillDesc } from "../src/data/skill-desc.js";
import { SKILLS, skillById } from "../src/data/skills.js";
import { effectBriefs, effectChip, effectTip, unitEffects } from "../src/ui/effects.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { fromAscii, settle } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/skill-ai.js").Unit} Unit */

const BURNING = ["firering", "sparks", "lordFire", "bossTriple", "nHibachi", "nYakeiwa", "nHitodamari", "nHomurao", "nRouzuka", "nTetsumori", "nHaigarasu", "nHazebozu", "nHomurayuri", "nHikuimushi", "nHainomiko", "nAkenotori", "nYorugitsune", "nHomurabane", "nChouchinbo", "nTsunomaga"];
const scene = () => fromAscii(["#######", "#@m.M.#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
/** 必ず当たり、会心と回避は出ない乱数 */
const sure = () => ({ ...createRng(1), chance: (/** @type {number} */ p) => p > 0.5 });
/** @param {Unit} u @param {number} stage */
const ignite = (u, stage) => { for (let i = 0; i < stage; i++) addAilment(u, "burn", 0, "sparks"); };
/** @param {GameState} s @param {Unit} user @param {Unit} t @param {string} id */
const strike = (s, user, t, id) => strikeWith(s, sure(), user, t, skillById(id), s.monsters.includes(/** @type {any} */ (t)) === false);
/** 段階と残り @param {Unit} u */
const burn = (u) => [burnStage(u), u.ail.burn ?? 0];

test("炎上は 1 → 2 → 3 で止まり、毎回 10 ターンに戻る。切れたら段階ごと消え、次は 1 から", () => {
  const s = scene();
  const m = s.monsters[0];
  m.hpRate = 100;
  m.hp = unitPower(s, m).hp;
  for (const want of [1, 2, 3, 3]) {
    addAilment(m, "burn", 0, "sparks");
    assert.deepEqual(burn(m), [want, 10]);
    tickBurn(s, createRng(1));
    assert.deepEqual(burn(m), [want, 9]);
  }
  for (let i = 0; i < 9; i++) tickBurn(s, createRng(1));
  assert.deepEqual([m.ail.burn, m.ail.burnStage, isAiling(m)], [undefined, undefined, false]);
  assert.match(String(s.log.at(-1)), /炎上のダメージ: .*〔\+3〕（火が消えた）/);
  ignite(m, 1);
  assert.deepEqual(burn(m), [1, 10]);
  addAilment(m, "burn", 0, "x", 2);
  assert.equal(burnStage(m), 3, "技の側で、上がる段階を指定できる");
});

test("3 回当たる技でも +1 だけ。仲間と主人公が続けてかけると +2。敵の炎の技は味方を燃やす", () => {
  const s = scene();
  const m = s.monsters[0];
  m.hpRate = 100;
  m.hp = unitPower(s, m).hp;
  strike(s, s.allies[0], m, "bossTriple");
  assert.equal(s.events.filter((e) => e.kind === "attack").length, 3);
  assert.deepEqual(burn(m), [1, 10]);
  strike(s, s.player, m, "firering");
  assert.deepEqual(burn(m), [2, 10]);
  assert.match(s.log.join("\n"), /燃え上がった（炎上\+2）/);
  assert.deepEqual(s.events.flatMap((e) => (e.kind === "effect" ? [[e.effect, e.stage]] : [])), [["burn", 1], ["burn", 2]]);
  s.player.hp = 9999;
  strike(s, m, s.player, "sparks");
  assert.equal(burnStage(s.player), 1);
});

test("1 ターンの減りは相手の種類と段階で決まる（四捨五入、最低 1）", () => {
  const s = scene();
  const [m] = s.monsters;
  m.hpRate = 50;
  const boss = createBoss({ id: 60, species: "ooguro", x: 3, y: 1 });
  const mid = { ...structuredClone(m), id: 61, home: { x: 5, y: 1 } };
  const lair = { ...structuredClone(m), id: 62, lair: { x: 5, y: 1 } };
  const nushi = { ...structuredClone(m), id: 63, nushi: true };
  s.monsters.push(boss, mid, /** @type {any} */ (lair), nushi);
  s.player.level = 20;
  for (const [unit, rates] of /** @type {[Unit, number[]][]} */ ([
    [m, [0.02, 0.04, 0.06]], [nushi, [0.02, 0.04, 0.06]], [mid, [0.01, 0.02, 0.03]], [/** @type {any} */ (lair), [0.01, 0.02, 0.03]],
    [s.player, [0.01, 0.02, 0.03]], [s.allies[0], [0.01, 0.02, 0.03]], [boss, [0.005, 0.01, 0.015]],
  ])) {
    assert.equal(burnLoss(s, unit), 0);
    for (const rate of rates) {
      ignite(unit, 1);
      assert.equal(burnLoss(s, unit), Math.max(1, Math.round(unitPower(s, unit).hp * rate)), `${rate}`);
    }
  }
});

test("炎上の敵は、主人公と仲間の攻撃と技から 5・10・15% 多く受ける。味方が受ける分は増えない", () => {
  const s = scene();
  const m = s.monsters[0];
  for (const unit of [s.player, s.allies[0]]) for (const skill of [undefined, skillById("rockbreak")]) {
    delete m.ail.burn;
    const got = [0, 1, 2, 3].map((stage) => { if (stage) ignite(m, 1); return partyDamage(s, sure(), unit, m, 1000, skill); });
    assert.deepEqual(got.map((n) => Math.round((n / got[0]) * 100)), [100, 105, 110, 115]);
    delete m.ail.burnStage;
  }
  const lost = (/** @type {number} */ stage) => {
    const d = scene();
    d.player.level = 20;
    d.player.hp = 500;
    ignite(d.player, stage);
    strike(d, d.monsters[0], d.player, "rockbreak");
    return 500 - d.player.hp;
  };
  assert.ok(lost(0) > 0);
  assert.equal(lost(3), lost(0));
});

test("毒と炎上は同時にかかり、毒 → 炎上の順に減る。どちらの量も増えず、眠りは覚まさない", () => {
  const s = scene();
  const m = s.monsters[0];
  m.hpRate = 50;
  m.hp = unitPower(s, m).hp;
  m.ail.poison = 3;
  m.ail.sleep = 5;
  const poison = poisonLoss(s, m);
  ignite(m, 3);
  assert.equal(poisonLoss(s, m), poison);
  const hp = m.hp;
  tickPoison(s, createRng(1));
  tickBurn(s, createRng(1));
  assert.equal(hp - m.hp, poison + burnLoss(s, m));
  assert.equal(m.ail.sleep, 5);
  const ticks = s.events.flatMap((e) => (e.kind === "venom" ? [[e.amount, e.burn]] : []));
  assert.deepEqual(ticks, [[poison, undefined], [burnLoss(s, m), 3]]);
  const [a, b] = eventTimes(s.events);
  assert.ok(b.start > a.start, "数字が重ならない");
  const after = reduce({ ...scene(), monsters: [m] }, { type: "wait" });
  assert.deepEqual(after.events.flatMap((e) => (e.kind === "venom" ? [e.burn] : [])), [undefined, 3], "ターンの終わりに続けて減る");
});

test("炎上で倒した敵の経験値と仲間判定、大ボスの関門、主人公の復活は、毒と同じ", () => {
  const by = (/** @type {"poison" | "burn"} */ how, /** @type {(s: GameState) => void} */ set, /** @type {(s: GameState) => Unit} */ who) => {
    const s = scene();
    set(s);
    const unit = who(s);
    if (how === "poison") unit.ail.poison = 3;
    else ignite(unit, 1);
    (how === "poison" ? tickPoison : tickBurn)(s, createRng(3));
    return s;
  };
  /** @param {(s: GameState) => void} set @param {(s: GameState) => Unit} who @param {(s: GameState) => unknown} view */
  const same = (set, who, view) => { const got = view(by("burn", set, who)); assert.deepEqual(got, view(by("poison", set, who))); return got; };
  const foe = (/** @type {GameState} */ s) => s.monsters[0];
  const killed = /** @type {any[]} */ (same((s) => { s.monsters[0].hp = 1; s.charm = true; }, foe, (s) => [s.monsters.length, s.kills, s.player.exp, s.allies[0].exp, s.offer]));
  assert.ok(killed[0] === 0 && killed[2] > 0 && killed[4], "倒れて、経験値が入り、仲間になりたがる");
  const boss = (/** @type {Partial<import("../src/core/monster.js").Monster>} */ part) => (/** @type {GameState} */ s) => { s.monsters = [Object.assign(createBoss({ id: 60, species: "ooguro", x: 4, y: 1 }), part)]; };
  assert.deepEqual(same(boss({ hp: 2, locked: true }), foe, (s) => [s.monsters[0].hp, s.status]), [1, "playing"]);
  assert.ok(Number(same(boss({ hp: 1, gate: 0 }), foe, (s) => s.monsters[0].hp)) > 1, "関門で止まる");
  const hero = (/** @type {GameState} */ s) => s.player;
  assert.deepEqual(same((s) => { s.player.hp = 1; }, hero, (s) => [s.status, s.player.hp]), ["dead", 0]);
  const risen = /** @type {any[]} */ (same((s) => { s.player.hp = 1; s.inventory = ["lifelamp"]; }, hero, (s) => [s.status, s.player.hp, s.inventory.length]));
  assert.ok(risen[0] === "playing" && risen[1] > 1);
  const lost = by("burn", (s) => { s.allies[0].hp = 1; }, (s) => s.allies[0]);
  assert.equal(lost.allies.length, 0);
  assert.equal(causeText({ how: "burn" }), "炎上");
  assert.match(lost.log.join("\n"), /炎上/);
});

test("治すアイテムと技で消え、防ぐ装備で防げる。前の途中セーブが読め、炎上も保存できる", () => {
  const s = scene();
  s.monsters = [];
  s.inventory = ["clearleaf"];
  ignite(s.player, 2);
  ignite(s.allies[0], 3);
  const game = settle(createGame(1));
  assert.ok(!("burn" in game.player.ail) && isSavedGame(JSON.parse(JSON.stringify(game))), "炎上の項目がない保存も読める");
  ignite(game.player, 2);
  ignite(game.monsters[0], 3);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(game))));
  assert.deepEqual(JSON.parse(JSON.stringify(s)).player.ail, s.player.ail);
  const leaf = reduce(s, { type: "use", index: 0 });
  assert.deepEqual([isAiling(leaf.player), isAiling(leaf.allies[0])], [false, false]);
  const wind = structuredClone(s);
  wind.player.skills = [{ id: "purebreeze", cd: 0 }];
  const blown = reduce(wind, { type: "skill", slot: 0 });
  assert.deepEqual([isAiling(blown.player), isAiling(blown.allies[0])], [false, false]);
  const cure = structuredClone(s);
  cure.player.skills = [{ id: "clearwater", cd: 0 }];
  useSkill(cure, sure(), cure.player, { slot: 0, targets: [cure.allies[0]] }, false);
  assert.ok(!isAiling(cure.allies[0]));
  const ward = scene();
  ward.player.equipment.armor = "dragonmail";
  ward.player.hp = 500;
  strike(ward, ward.monsters[0], ward.player, "sparks");
  assert.ok(ward.player.hp < 500 && !isAiling(ward.player));
});

test("紅蓮斬りは毒でも炎上でも 1.5 倍、両方でも 1.5 倍のまま", () => {
  const lost = (/** @type {boolean} */ poison, /** @type {number} */ stage) => {
    const s = scene();
    if (poison) s.monsters[0].ail.poison = 3;
    ignite(s.monsters[0], stage);
    return partyDamage(s, sure(), s.player, s.monsters[0], 1000, skillById("crimsoncut"));
  };
  const plain = lost(false, 0);
  assert.equal(lost(true, 0), Math.floor(plain * COMBO.rate));
  assert.equal(lost(false, 1), Math.floor(plain * COMBO.rate * (1 + BURN.hurt[0])));
  assert.equal(lost(true, 1), lost(false, 1));
});

test("弱みを突く・乱れを見切る・命すすり・貫き光は炎上でも働き、貫き光は段階に関係なく 1 種類と数える", () => {
  const s = scene();
  const m = s.monsters[0];
  s.player.passives = ["ailHunt", "ailGuard"];
  const lance = () => partyDamage(s, sure(), s.player, m, 1000, skillById("lancelight"));
  const plain = lance();
  ignite(m, 1);
  assert.ok(ailHuntRate(s, s.player, m) > 1 && ailGuardRate(s, m, s.player) < 1);
  assert.equal(heroOpening(s, m, skillById("leechfang")), "synergy");
  assert.equal(lance(), Math.floor(plain * 1.25 * ailHuntRate(s, s.player, m) * 1.05));
  ignite(m, 2);
  assert.equal(lance(), Math.floor(plain * 1.25 * ailHuntRate(s, s.player, m) * 1.15));
  const pairs = pairsFor({ skills: ["crimsoncut", "leechfang", "lancelight", "venomstab"].map((id) => ({ id, cd: 0 })), passives: ["ailHunt", "ailGuard", "rhythm"] }, "firering");
  assert.equal(pairs.length, 7, "炎上を作り、毒を活かす");
});

test("名前は段階つき。札・説明に残り・毎ターンの量・受けるダメージの増える量を出し、色は毒と違う", () => {
  const s = scene();
  const m = s.monsters[0];
  ignite(m, 3);
  ignite(s.player, 2);
  const [e] = unitEffects(s, m);
  assert.deepEqual([e.id, e.turns, e.amount, e.stage], ["burn", 10, burnLoss(s, m), 3]);
  assert.equal(effectChip(e), `炎上+3 10（毎ターン −${e.amount}）`);
  assert.equal(effectBriefs(s, m)[0], `炎上+3（残り 10 ターン）: 毎ターン ${e.amount} ダメージ、受けるダメージ +15%`);
  assert.ok(effectTip(e).includes(`毎ターン ${e.amount} のダメージ`) && effectTip(e).includes("+15%"));
  assert.match(effectBriefs(s, s.player)[0], /^炎上\+2（残り 10 ターン）: 毎ターン \d+ ダメージ$/, "味方は受けるダメージが増えない");
  assert.deepEqual([EFFECTS.burn.color, FX_COLORS.burn], [COLOR.hot, COLOR.hot]);
  assert.notEqual(EFFECTS.burn.color, EFFECTS.poison.color);
});

test("当てると炎上 +1 が付くのは決めた 20 の技だけで、説明にも書いてある", () => {
  assert.deepEqual(SKILLS.filter((s) => s.ail === "burn" && !s.burnUp && !s.stoke).map((s) => s.id).sort(), [...BURNING].sort());
  for (const id of BURNING) assert.match(skillById(id).desc, /炎上 \+1/, id);
});

test("strongTurns のない状態異常の技は、中ボス・ボスには半分（切り上げ）。ある技はその値のまま。炎上はいつも 10 ターン", () => {
  const turns = (/** @type {string} */ id) => [false, true].map((strong) => ailTurns(skillById(id), strong));
  assert.deepEqual(turns("drowse"), [3, 2]);
  assert.deepEqual(turns("lullblow"), [4, 2]);
  assert.deepEqual(turns("mistcut"), [5, 4]);
  assert.deepEqual(turns("frostfang"), [2, 1]);
  const s = scene();
  const m = s.monsters[0];
  const drowse = (/** @type {{ x: number, y: number } | null} */ home) => { m.home = home; m.ail.sleep = 0; s.player.skills = [{ id: "drowse", cd: 0 }]; useSkill(s, sure(), s.player, { slot: 0, targets: [m] }, false); return m.ail.sleep; };
  assert.deepEqual([drowse(null), drowse({ x: 2, y: 1 })], [3, 2]);
  m.hp = 9999;
  strike(s, s.player, m, "sparks");
  assert.deepEqual(burn(m), [1, 10]);
  assert.match(skillDesc(skillById("drowse")), /。中ボス・ボスは 2 ターン$/);
  assert.match(heroDesc(skillById("vines")), /中ボス・ボスは 2 ターン/);
  for (const id of ["lullblow", "sparks", "beguile", "rockbreak"]) assert.equal(skillDesc(skillById(id)), skillById(id).desc, id);
});
