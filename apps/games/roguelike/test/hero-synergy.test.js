// 主人公の技とパッシブの相性（GD 165 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { damageEnemy } from "../src/core/actions.js";
import { addBuff } from "../src/core/buffs.js";
import { playerPower } from "../src/core/effective.js";
import { afterSkill, beforeSkill, drainUp, heroOpening, offerWeight, pairsFor, plagueSpread, synergyRate } from "../src/core/hero-synergy.js";
import { rollOptions } from "../src/core/level-choice.js";
import { tickPoison } from "../src/core/poison.js";
import { isSavedGame } from "../src/core/save.js";
import { skillOpening } from "../src/core/skill-choice.js";
import { HERO_SYNERGY, PASSIVE_SYNERGY, SYNERGY_RULES } from "../src/data/hero-synergy.js";
import { PASSIVE_FINDS, PASSIVES, passiveById } from "../src/data/passives.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** @param {string[]} rows @param {string[]} [skills] @param {string[]} [passives] */
function field(rows, skills = [], passives = []) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.player.level = 10;
  s.player.hp = playerPower(s).hp;
  s.player.skills = skills.map((id) => ({ id, cd: 0 }));
  s.player.passives = passives;
  for (const m of s.monsters) m.hp = 999;
  return s;
}
const ROW = ["######", "#@m..#", "######"];
/** @param {number} a @param {number} b @param {string} [why] */
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why ?? ""} ${a} ≠ ${b}`);
/** 当たるまで乱数を変えて 0 番目の技を使う @param {GameState} s @param {import("@kit/grid").Dir} [dir] */
function useHit(s, dir) {
  for (let seed = 1; seed < 80; seed++) {
    const next = reduce({ ...s, rngState: seed }, { type: "skill", slot: 0, dir });
    const hits = next.events.filter((e) => e.kind === "attack" && e.attacker === "player");
    if (hits.length > 0 && hits.every((e) => e.kind === "attack" && e.hit)) return next;
  }
  throw new Error("当たらなかった");
}

test("覚えられるどの技にも好相性の相手があり、印の id はどれも実在する", () => {
  const all = { ...HERO_SYNERGY, ...PASSIVE_SYNERGY };
  for (const { id } of HERO_SKILLS.learn) {
    const mine = HERO_SYNERGY[id];
    assert.ok(mine, `${id} に相性がない`);
    const mate = Object.entries(all).some(([other, o]) => other !== id && (mine.gives?.some((t) => o.wants?.includes(t)) || mine.wants?.some((t) => "gives" in o && o.gives?.includes(t))));
    assert.ok(mate, `${id} と好相性のものがない`);
  }
  for (const id of Object.keys(HERO_SYNERGY)) assert.equal(skillById(id).id, id);
  for (const id of Object.keys(PASSIVE_SYNERGY)) assert.equal(passiveById(id).id, id);
});

test("条件を満たした技だけ強くなり、主人公以外と通常の攻撃は変わらない", () => {
  const s = field(ROW);
  const [m] = s.monsters;
  const rate = (/** @type {string} */ id) => synergyRate(s, s.player, m, skillById(id));
  for (const id of ["firering", "boltthrust", "rockbreak", "windblade", "lancelight"]) near(rate(id), 1, id);
  m.ail.poison = 3;
  near(rate("firering"), 1.5);
  near(rate("lancelight"), 1.25);
  m.ail.haze = 3;
  m.ail.bind = 3;
  near(rate("boltthrust"), 1.5);
  near(rate("lancelight"), 1.75);
  m.ail.sleep = 3;
  near(rate("lancelight"), 1.75, "3 種類まで");
  near(synergyRate(s, {}, m, skillById("firering")), 1, "仲間は変わらない");
  near(synergyRate(s, s.player, m), 1, "通常の攻撃");
  addBuff(s.player, { atk: 1, def: 1.5, turns: 5 });
  near(rate("rockbreak"), 1.5);
  m.x += 2;
  near(rate("windblade"), 1.24);
});

test("命すすりは、状態異常の敵からだけ 2 倍吸う", () => {
  const s = field(ROW);
  const skill = skillById("leechfang");
  assert.equal(drainUp(s, s.player, s.monsters[0], skill), 1);
  s.monsters[0].ail.poison = 2;
  assert.equal(drainUp(s, s.player, s.monsters[0], skill), 2);
  assert.equal(drainUp(s, {}, s.monsters[0], skill), 1);
});

test("突き飛ばし: 壁にぶつけると足が止まり、広い所では止まらない。壁当てがあればダメージが増える", () => {
  const plain = useHit(field(ROW, ["shove"]), "e");
  assert.ok(plain.monsters[0].ail.bind > 0);
  assert.ok(plain.events.some((e) => e.kind === "crash"));
  const open = useHit(field(["########", "#@m....#", "########"], ["shove"]), "e");
  assert.equal(open.monsters[0].ail.bind, 0);
  const slam = useHit(field(ROW, ["shove"], ["slam"]), "e");
  assert.ok(slam.monsters[0].hp < plain.monsters[0].hp);
});

test("つむじ払い: 毒の敵がいれば、まだ毒でない敵だけに毒が広がる", () => {
  const rows = ["#####", "#m..#", "#@..#", "#m..#", "#####"];
  const clean = useHit(field(rows, ["whirl"]));
  assert.ok(clean.monsters.every((m) => m.ail.poison === 0));
  const s = field(rows, ["whirl"]);
  s.monsters[0].ail.poison = 2;
  const next = useHit(s);
  assert.ok(next.monsters.every((m) => m.ail.poison > 0));
  assert.ok(next.monsters[0].ail.poison < 2, "もう毒の敵は延びない");
});

test("毒の連鎖: 主人公が倒した毒の敵から隣へ移る。毒の最後のターンで倒れても移り、ないときは移らない", () => {
  const rows = ["######", "#@mm.#", "######"];
  /** @param {string[]} passives */
  const dead = (passives) => {
    const s = field(rows, [], passives);
    s.monsters[0].ail.poison = 1;
    s.monsters[0].hp = 1;
    return s;
  };
  const tick = dead(["plague"]);
  tickPoison(tick, createRng(1));
  assert.deepEqual([tick.monsters.length, tick.monsters[0].ail.poison], [1, SYNERGY_RULES.plagueTurns]);
  const hit = dead(["plague"]);
  damageEnemy(hit, createRng(1), hit.monsters[0], 5, hit.player);
  assert.equal(hit.monsters[0].ail.poison, SYNERGY_RULES.plagueTurns);
  const none = dead([]);
  damageEnemy(none, createRng(1), none.monsters[0], 5, none.player);
  assert.equal(none.monsters[0].ail.poison, 0);
  const ally = dead(["plague"]);
  plagueSpread(ally, ally.monsters[0], {});
  assert.equal(ally.monsters[1].ail.poison, 0, "仲間が倒したときは移らない");
});

test("攻防一体と背水は、条件を満たす間だけ通常の攻撃にも効く", () => {
  const s = field(ROW, [], ["bastion", "brink", "brink"]);
  const [m] = s.monsters;
  near(synergyRate(s, s.player, m), 1);
  addBuff(s.player, { atk: 1, def: 1.5, turns: 5 });
  near(synergyRate(s, s.player, m), 1.2);
  s.player.hp = Math.floor(playerPower(s).hp * SYNERGY_RULES.brinkHp);
  near(synergyRate(s, s.player, m), 1.6);
});

test("技つなぎはちがう技だけ、3 ターン以内だけ。癒やしの高ぶりは次の攻撃の技 1 回だけ", () => {
  const s = field(ROW, [], ["chain", "fervor"]);
  const [m] = s.monsters;
  const use = (/** @type {string} */ id) => {
    const skill = skillById(id);
    const plan = beforeSkill(s, skill, [m]);
    const rate = synergyRate(s, s.player, m, skill);
    afterSkill(s, skill, [m], plan);
    return rate;
  };
  near(use("crimsoncut"), 1);
  near(use("crimsoncut"), 1, "同じ技");
  near(use("allout"), 1.2, "つながった");
  s.turn += SYNERGY_RULES.chainTurns + 1;
  near(use("crimsoncut"), 1, "間があいた");
  use("soothe");
  near(use("allout"), 1.6, "つなぎ +20% と高ぶり +40%");
  near(use("crimsoncut"), 1.2, "高ぶりは 1 回だけ");
  assert.equal(s.player.flow?.surge, undefined);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  assert.ok(!isSavedGame({ ...JSON.parse(JSON.stringify(s)), player: { ...s.player, flow: 3 } }));
});

test("たけり声は攻撃の技の待ちを縮め、会心の呼吸は決め技のあとに縮める。縮まない技はそのまま", () => {
  const s = field(ROW, ["rally", "crimsoncut", "venomstab", "soothe"], ["rhythm"]);
  const [m] = s.monsters;
  const cds = () => s.player.skills.map((x) => x.cd);
  for (const x of s.player.skills) x.cd = 5;
  afterSkill(s, skillById("rally"), [s.player], beforeSkill(s, skillById("rally"), [s.player]));
  assert.deepEqual(cds(), [5, 3, 5, 5]);
  afterSkill(s, skillById("crimsoncut"), [m], beforeSkill(s, skillById("crimsoncut"), [m]));
  assert.deepEqual(cds(), [5, 3, 5, 5], "決め技でなければ縮まない");
  m.ail.poison = 3;
  afterSkill(s, skillById("crimsoncut"), [m], beforeSkill(s, skillById("crimsoncut"), [m]));
  assert.deepEqual(cds(), [4, 3, 5, 4]);
});

test("ねらい目: 相性の条件を満たす技が光る。距離だけのものは光らない", () => {
  const s = field(ROW, ["firering", "windblade"]);
  assert.equal(skillOpening(s, 0), null);
  s.monsters[0].ail.poison = 3;
  assert.equal(skillOpening(s, 0), "synergy");
  assert.equal(skillOpening(s, 1), null);
  assert.equal(heroOpening(s, s.monsters[0], skillById("crimsoncut")), "prey");
});

test("好相性のものは候補に出やすく、核のパッシブは噛み合う技を持つまで出ない", () => {
  const s = field(ROW);
  const cores = PASSIVES.filter((p) => PASSIVE_SYNERGY[p.id]?.core).map((p) => p.id);
  const count = (/** @type {number} */ level, /** @type {string} */ id) => {
    let n = 0;
    for (let seed = 1; seed <= 400; seed++) if (rollOptions(s, createRng(seed), level).some((o) => o.id === id)) n++;
    return n;
  };
  for (const id of cores) assert.equal(count(PASSIVE_FINDS.level, id), 0, id);
  const before = count(8, "crimsoncut");
  s.player.skills = [{ id: "venomstab", cd: 0 }];
  assert.ok(count(8, "crimsoncut") > before * 1.5);
  assert.ok(count(PASSIVE_FINDS.level, "plague") > 0);
  assert.equal(count(PASSIVE_FINDS.level, "slam"), 0);
  assert.deepEqual(pairsFor(s.player, "firering"), ["毒牙突き"]);
  assert.equal(offerWeight(s.player, "plague"), SYNERGY_RULES.weight);
});
