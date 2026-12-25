// P33b で足したアイテム・装備と、効果の見直し（GD 40 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce, createGame } from "../src/core/reduce.js";
import { allyAttack, hurtParty, playerAttack } from "../src/core/actions.js";
import { allyPower, playerPower } from "../src/core/effective.js";
import { cooldownOf, strikeRate } from "../src/core/gear-effects.js";
import { monsterStats } from "../src/core/monster.js";
import { playerStats } from "../src/core/stats.js";
import { tickSurvival } from "../src/core/survival.js";
import { NUSHI } from "../src/data/nushi.js";
import { RECRUIT, SATIETY } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { itemById } from "../src/data/items.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 1, y: 1, w: 9, h: 3 }] };

/** @param {string} row 1 行目の中身（9 マス） @param {string[]} kinds @param {object} [options] @returns {GameState} */
function setup(row, kinds, options = {}) {
  const s = fromAscii(["###########", `#${row}#`, "#.........#", "#.........#", "###########"], { ...ROOM, ...options });
  s.inventory = kinds;
  return s;
}
const NONE = { weapon: null, armor: null, accessory: null };
const log = (/** @type {GameState} */ s) => s.log.join("\n");

test("命つなぎの灯: 倒れる一撃で一度だけ HP 半分で立ち上がり、灯は消える。2 度目は倒れる", () => {
  const s = setup("@........", ["herb", "lifelamp"]);
  hurtParty(s, s.player, 999);
  assert.equal(s.status, "playing");
  assert.equal(s.player.hp, Math.floor(playerPower(s).hp * itemById("lifelamp").amount));
  assert.deepEqual(s.inventory, ["herb"]);
  hurtParty(s, s.player, 999);
  assert.equal(s.status, "dead");
});

test("命つなぎの灯: 空腹で倒れるときも効き、仲間には効かない。自分では使えず、ターンも減らない", () => {
  const s = setup("@M.......", ["lifelamp"]);
  const held = reduce(s, { type: "use", index: 0 });
  assert.equal(held.turn, s.turn);
  assert.deepEqual(held.inventory, ["lifelamp"]);
  assert.match(log(held), /持っているだけ/);
  hurtParty(s, s.allies[0], 999);
  assert.deepEqual([s.allies.length, s.inventory.length], [0, 1]);
  Object.assign(s.player, { hp: 1, satiety: 0 });
  tickSurvival(s);
  assert.equal(s.status, "playing");
  assert.ok(s.player.hp > 1);
});

test("帰り鈴: 最後に倒れた仲間が主人公より 1 Lv 低く、個体値・スキル・作戦そのままに HP 半分で戻り、二度は戻らない", () => {
  const s = setup("@M.U.....", ["homebell", "homebell"], { level: 6, ivs: 9 });
  s.player.level = 10;
  Object.assign(s.allies[1], { role: "tank", exp: 250, skills: [{ id: "whirl", cd: 3 }], tactic: "follow", equipment: { ...NONE, weapon: "club" } });
  hurtParty(s, s.allies[0], 999);
  hurtParty(s, s.allies[0], 999);
  assert.equal(s.allies.length, 0);
  const after = reduce(s, { type: "use", index: 0 });
  const a = after.allies[0];
  assert.deepEqual([a.species, a.level, a.exp, a.ivs.atk, a.tactic, a.skills.map((k) => k.id)], ["tsunousa", 9, 230, 9, "follow", ["whirl"]]);
  assert.deepEqual(a.equipment, NONE, "装備は倒れたときに戻っている");
  assert.ok(a.hp >= Math.floor(monsterStats(a).hp / 2) && a.hp < monsterStats(a).hp);
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after, "保存できる形");
  assert.equal(a.role, undefined);
  const chosen = reduce(after, { type: "allyPick", index: 1 });
  const back = chosen.allies[0];
  assert.equal(back.role, "attacker");
  assert.equal(back.hp, Math.floor(allyPower(back).hp / 2));
  const again = reduce(chosen, { type: "use", index: 0 });
  assert.equal(again.turn, after.turn, "呼び戻せる仲間がいなければ使わない");
  assert.equal(again.inventory.length, after.inventory.length);
});

test("帰り鈴: 仲間がいっぱいなら使えず、減らない。別れた仲間は対象にならない", () => {
  const s = setup("@MUK.....", ["homebell"]);
  assert.equal(s.allies.length, RECRUIT.maxAllies);
  s.fallen = structuredClone(s.allies[0]);
  const full = reduce(s, { type: "use", index: 0 });
  assert.deepEqual([full.turn, full.inventory.length], [s.turn, 1]);
  assert.match(log(full), /いっぱい/);
  const left = reduce(setup("@M.......", []), { type: "farewell", id: 100 });
  assert.ok(!left.fallen);
});

test("縛り縄: 最初の敵だけが動けず、中ボス・ボスには短い。外れても減る", () => {
  const item = itemById("snare");
  const s = setup("@M..m..k.", ["snare"], { level: 3 });
  assert.equal(reduce(s, { type: "use", index: 0 }), s, "向きが要る");
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  assert.equal(after.monsters[0].ail.bind, (item.turns ?? 0) - 1, "使ったターンの終わりに 1 減る");
  assert.equal(after.monsters[0].x, s.monsters[0].x);
  assert.equal(after.monsters[1].ail.bind, 0);
  const mid = structuredClone(s);
  mid.monsters[0].home = { x: 5, y: 1 };
  assert.equal(reduce(mid, { type: "use", index: 0, dir: "e" }).monsters[0].ail.bind, (item.strongTurns ?? 0) - 1);
  const miss = reduce(s, { type: "use", index: 0, dir: "s" });
  assert.deepEqual([miss.inventory.length, miss.turn], [0, 1]);
});

test("眠り粉: 中ボスとボスには短い", () => {
  const item = itemById("dust");
  const s = setup("@..k...m.", ["dust"]);
  s.monsters[0].home = { x: 4, y: 1 };
  const after = reduce(s, { type: "use", index: 0 });
  const by = (/** @type {string} */ id) => after.monsters.find((m) => m.species === id)?.ail.sleep;
  assert.equal(by("karatoge"), (item.strongTurns ?? 0) - 1);
  assert.equal(by("mokori"), (item.turns ?? 0) - 1);
});

test("なつき団子: 次に倒した敵が必ず申し出て、効き目は 1 回。重ねては使えない", () => {
  for (let r = 1; r <= 40; r++) {
    const s = setup("@m.......", ["charmdango", "charmdango"], { rngState: r });
    s.monsters[0].hp = 1;
    s.monsters[0].sleep = 9;
    const ready = reduce(s, { type: "use", index: 0 });
    assert.equal(ready.charm, true);
    assert.equal(reduce(ready, { type: "use", index: 0 }).inventory.length, 1, "重ねて使えない");
    const after = reduce({ ...ready, player: { ...ready.player, level: 10 } }, { type: "attack", dir: "e" });
    if (after.kills === 0) continue;
    assert.ok(after.offer, `seed ${r}`);
    assert.equal(after.charm, false);
  }
});

test("なつき団子: ぬしには使われず、次の敵に残る", () => {
  let kept = 0;
  for (let r = 1; r <= 60; r++) {
    const s = setup("@m.......", [], { rngState: r });
    s.charm = true;
    Object.assign(s.monsters[0], { hp: 1, nushi: true, title: "森の" });
    const after = reduce({ ...s, player: { ...s.player, level: 10 } }, { type: "attack", dir: "e" });
    if (after.kills === 0) continue;
    assert.equal(after.charm, true);
    if (!after.offer) kept += 1;
  }
  assert.ok(kept > 0 && NUSHI.recruitRate < 1, "ぬしは今までどおりの確率");
});

test("狩人の鉈は普通の敵、王討ちの剣は中ボス・ボス・ぬしへの通常の攻撃だけが強くなる", () => {
  const s = setup("@m..B....", []);
  const [plain, boss] = s.monsters;
  const mid = { ...plain, home: { x: 2, y: 1 } };
  const nushi = { ...plain, nushi: true };
  const rates = (/** @type {string} */ id) => [plain, mid, nushi, boss].map((m) => strikeRate({ ...NONE, weapon: id }, m));
  assert.deepEqual(rates("hatchet"), [1.3, 1, 1, 1]);
  assert.deepEqual(rates("kingblade"), [1, 1.3, 1.3, 1.3]);
  assert.deepEqual(rates("club"), [1, 1, 1, 1]);
  const damage = (/** @type {string} */ id, /** @type {boolean} */ ally) => {
    const t = setup("@mM......", [], { level: 5 });
    t.monsters[0].hp = 999;
    const unit = ally ? t.allies[0] : t.player;
    unit.equipment = { ...NONE, weapon: id };
    const rng = createRng(3);
    if (ally) allyAttack(t, rng, t.allies[0], 0); else playerAttack(t, rng, 0);
    return 999 - t.monsters[0].hp;
  };
  for (const ally of [false, true]) assert.ok(damage("hatchet", ally) > damage("fangknife", ally), "攻撃 +4 どうしで比べる");
});

test("疾風の足袋: 速さが上がり、素早い敵の 2 回行動を防ぐ。仲間が着ければ 2 回動く", () => {
  const item = itemById("swiftsocks");
  const s = setup("@.......h", [], { level: 5 });
  const before = playerPower(s).spd;
  s.player.equipment = { ...NONE, accessory: "swiftsocks" };
  assert.equal(playerPower(s).spd, before + (item.bonus?.spd ?? 0));
  const steps = (/** @type {boolean} */ worn) => {
    const t = setup("@......h.", [], { level: 1 });
    t.monsters[0].ivs.spd = 15;
    const spd = monsterStats(t.monsters[0]).spd;
    assert.ok(spd >= playerStats(1).spd * 1.5 && spd < (playerStats(1).spd + 4) * 1.5, "試す速さ");
    if (worn) t.player.equipment = { ...NONE, accessory: "swiftsocks" };
    return t.monsters[0].x - reduce(t, { type: "wait" }).monsters[0].x;
  };
  assert.deepEqual([steps(false), steps(true)], [2, 1]);
  const a = setup("@M.......", []).allies[0];
  assert.equal(allyPower({ ...a, equipment: { ...NONE, accessory: "swiftsocks" } }).spd, allyPower(a).spd + 4);
});

test("時縮めの指輪: 主人公も仲間もスキルのクールタイムが 1 短くなり、1 より短くはならない", () => {
  const unit = { equipment: { ...NONE, accessory: "hourring" } };
  assert.deepEqual([cooldownOf(unit, 4), cooldownOf(unit, 1), cooldownOf({ equipment: NONE }, 4), cooldownOf({}, 4)], [3, 1, 4, 4]);
  const s = setup("@m.......", []);
  s.monsters[0].hp = 999;
  s.player.skills = [{ id: "rockbreak", cd: 0 }];
  const cd = (/** @type {string | null} */ accessory) => reduce({ ...s, player: { ...s.player, hp: 999, equipment: { ...NONE, accessory } } }, { type: "skill", slot: 0, dir: "e" }).player.skills[0].cd;
  assert.equal(cd(null), skillById("rockbreak").cooldown - 1);
  assert.equal(cd("hourring"), skillById("rockbreak").cooldown - 2);
});

test("腹持ちの帯: 仲間が着けても主人公の満腹度の減りが半分になる", () => {
  const left = (/** @type {string | null} */ accessory) => {
    let s = setup("@M.......", []);
    s.allies[0].equipment = { ...NONE, accessory };
    for (let i = 0; i < SATIETY.decayInterval * 4; i++) s = { ...reduce(s, { type: "wait" }), monsters: [] };
    return SATIETY.max - s.player.satiety;
  };
  assert.deepEqual([left(null), left("sash")], [4, 2]);
});

test("仲間が 1 体もいないときは仲間になりやすい", () => {
  const rate = (/** @type {string} */ row) => {
    let offers = 0;
    let kills = 0;
    for (let r = 1; r <= 1500; r++) {
      const s = setup(row, [], { rngState: r });
      s.monsters[0].hp = 1;
      const after = reduce({ ...s, allies: s.allies.map((a) => ({ ...a, sleep: 9, ail: { ...a.ail, sleep: 9 } })) }, { type: "attack", dir: "e" });
      if (after.kills > 0) kills += 1;
      if (after.offer) offers += 1;
    }
    return offers / kills;
  };
  assert.ok(rate("@m.......") > rate("@m......M") * 1.25);
});

test("新しい冒険の state は保存でき、新しいアイテムは説明に効き目が書いてある", () => {
  const s = createGame(5);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  for (const id of ["homebell", "lifelamp"]) assert.ok(itemById(id).description.includes(`${itemById(id).amount * 100}%`), id);
  for (const id of ["snare", "dust"]) for (const n of [itemById(id).turns, itemById(id).strongTurns]) assert.ok(itemById(id).description.includes(`${n} ターン`), id);
  for (const id of ["hatchet", "kingblade"]) assert.ok(itemById(id).description.includes(`${itemById(id).amount} 倍`), id);
});
