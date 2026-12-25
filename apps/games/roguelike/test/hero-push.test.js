// 主人公の押す技（突き飛ばし・風きり刃）と壁当て（GD 263 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { createRng } from "@kit/rng";
import { slamSkill } from "../scripts/bot-push.js";
import { enemyTurn } from "../src/core/ai.js";
import { monsterPower, playerPower } from "../src/core/effective.js";
import { heroPush, pushViews } from "../src/core/hero-push.js";
import { rollDamage } from "../src/core/combat.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { offerWeight } from "../src/core/hero-synergy.js";
import { skillReach } from "../src/core/skill-choice.js";
import { strikeWith } from "../src/core/skill-strike.js";
import { addAilment, burnStage } from "../src/core/skills.js";
import { BURN } from "../src/data/burn.js";
import { MIDBOSS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/monster.js").Monster} Monster */

/** 種類ごとの敵にする上書き @type {Record<string, (s: GameState) => Partial<Monster>>} */
const KINDS = {
  foe: () => ({}),
  mid: (s) => ({ home: { x: s.monsters[0].x, y: s.monsters[0].y } }),
  lord: (s) => ({ lair: s.map.rooms[0], still: false }),
  boss: (s) => { s.bossRoom = s.map.rooms[0]; s.bossMet = true; return { species: "ooguro" }; },
};

/** @param {string[]} rows @param {{ kind?: string, passives?: string[], skill?: string, more?: Partial<Monster> }} [options] */
function field(rows, { kind = "foe", passives = [], skill = "shove", more = {} } = {}) {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.player.level = 10;
  s.player.hp = playerPower(s).hp;
  s.player.skills = [{ id: skill, cd: 0 }];
  s.player.passives = passives;
  for (const m of [...s.monsters, ...s.allies]) m.hp = 999;
  Object.assign(s.monsters[0], KINDS[kind](s), more);
  return s;
}
/** @param {GameState} s @param {string} [skill] */
const push = (s, skill = "shove") => { heroPush(s, createRng(5), s.monsters[0], skillById(skill)); return s; };
const LONG = ["##########", "#@m......#", "##########"];
const WALL = ["#####", "#@m##", "#####"];
/** @param {GameState} s */
const hurt = (s) => s.events.flatMap((e) => (e.kind === "damage" ? [e.target] : []));
/** @param {GameState} s */
const chases = (s) => s.events.filter((e) => e.kind === "attack" && e.attacker !== "player" && Number(e.attacker) >= 100).length;

test("押せる距離と足止めは、相手の種類ごとに決まる。広い所では足は止まらない", () => {
  const far = Object.keys(KINDS).map((kind) => { const [m] = push(field(LONG, { kind })).monsters; return [m.x - 2, m.ail.bind]; });
  assert.deepEqual(far, [[3, 0], [2, 0], [2, 0], [1, 0]]);
  assert.deepEqual(Object.keys(KINDS).map((kind) => push(field(WALL, { kind })).monsters[0].ail.bind), [3, 1, 1, 1]);
  const blade = Object.keys(KINDS).map((kind) => push(field(LONG, { kind }), "windblade").monsters[0].x - 2);
  assert.deepEqual(blade, [1, 0, 0, 0]);
  assert.deepEqual(Object.keys(KINDS).map((kind) => push(field(WALL, { kind }), "windblade").monsters[0].ail.bind), [1, 0, 0, 0]);
});

test("大きい体は、全部のマスが通れるときだけ動き、何体にもぶつかる", () => {
  const rows = ["#########", "#@m.....#", "#....####", "#########"];
  const s = push(field(rows, { kind: "mid", more: { size: 2 } }));
  assert.deepEqual([s.monsters[0].x, s.monsters[0].ail.bind], [3, 1], "下の段の壁で止まる");
  const two = push(field(["########", "#@m.m..#", "#...m..#", "########"], { more: { size: 2 }, passives: ["slam"] }));
  assert.deepEqual(hurt(two), [1, 2, 3], "押した敵と、ぶつけられた 2 体に 1 回ずつ");
  assert.deepEqual(two.monsters.map((m) => m.ail.bind), [3, 3, 3]);
});

test("踏ん張っている間は動かず、予告のマスもずれない。数えの charge では踏ん張らない", () => {
  const omen = { cells: [{ x: 1, y: 1 }], turn: 0 };
  /** @type {[string, Partial<Monster>][]} */
  const held = [["mid", { omen }], ["lord", { omen }], ["boss", { omen }], ["boss", { locked: true }], ["boss", { aloft: true }], ["mid", { under: 2 }], ["mid", { disguised: true }], ["mid", { species: "tamezuchi", charge: 2 }]];
  for (const [kind, more] of held) {
    const s = push(field(LONG, { kind, more: structuredClone(more) }));
    assert.equal(s.monsters[0].x, 2, JSON.stringify(more));
    assert.deepEqual(s.monsters[0].omen, more.omen);
    assert.ok(s.log.some((l) => l.includes("踏ん張っていて動かない")), JSON.stringify(more));
  }
  for (const more of [{ species: "tamezuchi", charge: -2 }, { species: "yobigane", charge: 3 }]) assert.equal(push(field(LONG, { kind: "mid", more })).monsters[0].x, 4, JSON.stringify(more));
  assert.equal(push(field(LONG, { kind: "mid", more: { omen } }), "windblade").log.length, 0, "押さない技では知らせない");
  const s = field(LONG, { kind: "mid", more: { species: "tsuzurabake", disguised: true } });
  for (let seed = 1; s.monsters[0].disguised; seed++) strikeWith(s, createRng(seed), s.player, s.monsters[0], skillById("shove"), false);
  assert.deepEqual([s.monsters[0].x, s.monsters[0].hp < 999], [2, true], "正体を現した一撃でも、ダメージだけ");
});

test("大ボスとぬし専用モンスターは部屋から出ず、中ボスは持ち場から 4 マスまで。境目では、ぶつかったことにしない", () => {
  for (const kind of ["lord", "boss"]) {
    const s = field(LONG, { kind });
    const room = { x: 1, y: 1, w: 2, h: 1 };
    if (kind === "boss") s.bossRoom = room; else s.monsters[0].lair = room;
    push(s);
    assert.deepEqual([s.monsters[0].x, s.monsters[0].ail.bind, s.events.length], [2, 0, 0], kind);
  }
  const s = push(field(LONG, { kind: "mid", more: { home: { x: 6, y: 1 }, x: 9 - 1 } }));
  assert.equal(s.monsters[0].ail.bind, 1, "持ち場の中の壁なら、ぶつかる");
  const out = field(["##############", "#@..m........#", "##############"], { kind: "mid", more: { home: { x: 1, y: 1 } } });
  push(out);
  assert.deepEqual([out.monsters[0].x, out.monsters[0].ail.bind], [1 + MIDBOSS.leash + 2, 0]);
});

test("押し出された中ボスは、相手が見えていても持ち場の範囲へ戻る（ワープする中ボスと、大きい体も）", () => {
  for (const more of [{}, { species: "yuragi", charge: 99 }, { size: 2 }]) {
    const s = field(["############", "#......m..@#", "#..........#", "############"], { kind: "mid", more: { home: { x: 3, y: 1 }, alert: 0, ...more } });
    s.player.hp = 99999;
    const [m] = s.monsters;
    for (let i = 0; i < 6; i++) { s.turn++; enemyTurn(s, createRng(i + 1), m); }
    assert.ok(m.x - 3 <= MIDBOSS.leash, `${JSON.stringify(more)}: ${m.x}`);
  }
});

test("壁当て: 敵にぶつけると 2 体とも攻撃の 70% のダメージと足止め。持たなければ、押した敵の足止めだけ", () => {
  const rows = ["#######", "#@mu..#", "#######"];
  const s = field(rows, { passives: ["slam"] });
  const rng = createRng(5);
  const want = s.monsters.map((m) => 999 - rollDamage(rng, playerPower(s).atk * 0.7, monsterPower(m).def));
  push(s);
  assert.deepEqual(s.monsters.map((m) => [m.hp, m.ail.bind]), want.map((hp) => [hp, 3]));
  assert.deepEqual(push(field(rows, { passives: ["slam"] }), "windblade").monsters.map((m) => m.ail.bind), [1, 1]);
  const plain = field(["#######", "#@mu..#", "#######"]);
  addAilment(plain.monsters[0], "poison", 9, "x");
  push(plain);
  assert.deepEqual(plain.monsters.map((m) => [m.hp, m.ail.bind, m.ail.poison]), [[999, 3, 9], [999, 0, 0]]);
  const last = field(rows, { passives: ["slam"] });
  last.monsters[1].hp = 1;
  push(last);
  assert.deepEqual([last.monsters.length, last.kills, last.player.exp > 0], [1, 1, true], "ぶつけられて倒れた敵も、主人公が倒した扱い");
  const boss = field(rows, { kind: "boss", passives: ["slam"] });
  assert.deepEqual(push(boss).monsters.map((m) => m.ail.bind), [1, 3]);
});

test("影・化けた敵・土の中の敵にぶつけたら、壁と同じ", () => {
  for (const more of [{ shade: true }, { disguised: true }, { under: 2 }]) {
    const s = field(["#######", "#@mu..#", "#######"], { passives: ["slam"] });
    Object.assign(s.monsters[1], more);
    push(s);
    assert.deepEqual([hurt(s), s.monsters[1].hp, s.monsters[1].ail.bind], [[1], 999, 0], JSON.stringify(more));
    assert.deepEqual(s.events.flatMap((e) => (e.kind === "crash" ? [e.into] : [])), ["wall"]);
  }
});

test("仲間にぶつけると、その仲間が 1 回だけ追撃する。眠り・魅了・ついてきて・攻撃してはいけない敵・倒れた敵には出さない", () => {
  const rows = ["#######", "#@mM..#", "#######"];
  const make = () => field(rows, { passives: ["slam"] });
  const s = push(make());
  assert.deepEqual([chases(s), s.allies[0].hp, s.allies[0].x], [1, 999, 3]);
  /** @type {((s: GameState) => void)[]} */
  const quiet = [(x) => { x.allies[0].ail.sleep = 2; }, (x) => { x.allies[0].ail.enchant = 2; }, (x) => { x.allies[0].tactic = "follow"; }, (x) => { x.monsters[0].stance = 2; }, (x) => { x.monsters[0].hp = 1; }, (x) => { x.player.passives = []; }];
  quiet.forEach((change, i) => { const x = make(); change(x); assert.equal(chases(push(x)), 0, String(i)); });
  const wide = push(field(["#######", "#@m.M.#", "#...M.#", "#######"], { passives: ["slam"], more: { size: 2 } }));
  assert.deepEqual(wide.events.flatMap((e) => (e.kind === "attack" ? [e.attacker] : [])), [100], "並び順で先の 1 体だけ");
});

test("毒と炎上は、まだかかっていない相手にだけ 3 ターン移る。燃え広がりと重なっても、段階は 1 つだけ", () => {
  const rows = ["#######", "#@mu..#", "#######"];
  const sick = (/** @type {string[]} */ passives = ["slam"]) => {
    const s = field(rows, { passives });
    addAilment(s.monsters[0], "poison", 9, "x");
    addAilment(s.monsters[0], "burn", 0, "x", 2);
    return s;
  };
  const [, fresh] = push(sick()).monsters;
  assert.deepEqual([fresh.ail.poison, fresh.ail.burn, burnStage(fresh)], [3, 3, 1]);
  const already = sick();
  addAilment(already.monsters[1], "poison", 1, "y");
  addAilment(already.monsters[1], "burn", 0, "y", 2);
  push(already);
  assert.deepEqual([already.monsters[1].ail.poison, already.monsters[1].ail.burn, burnStage(already.monsters[1])], [1, BURN.turns, 2]);
  const spread = sick(["slam", "wildfire", "plague"]);
  spread.monsters[0].hp = 1;
  push(spread);
  assert.deepEqual([spread.monsters.length, burnStage(spread.monsters[0]), spread.monsters[0].ail.burn], [1, 1, BURN.turns]);
  const dead = sick();
  dead.monsters[0].hp = 1;
  push(dead);
  assert.deepEqual([dead.monsters[0].ail.poison, burnStage(dead.monsters[0])], [3, 1], "押した敵が倒れても、控えた分は移る");
});

test("仲間と敵の風きり刃は押さず、ほかの押す技は今までどおり（中ボスは動かない）", () => {
  const s = field(["##########", "#.M.u....#", "##########"]);
  const [ally, foe] = [s.allies[0], s.monsters[0]];
  const use = (/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ id, enemy = false) => { for (let i = 1; i < 9; i++) strikeWith(s, createRng(i), a, b, skillById(id), enemy); };
  use(ally, foe, "windblade");
  use(foe, ally, "windblade", true);
  assert.deepEqual([ally.x, foe.x, foe.ail.bind], [2, 4, 0]);
  foe.home = { x: 4, y: 1 };
  use(ally, foe, "gustwing");
  assert.equal(foe.x, 4);
  foe.home = null;
  use(ally, foe, "gustwing");
  assert.deepEqual([foe.x, foe.ail.bind], [8, 0], "壁にぶつけても足は止まらない");
});

test("盤面に出した止まるマスと、実際に止まるマスが同じ。何にぶつかるかと、動かない敵も分かる", () => {
  const rows = ["###########", "#.........#", "#..m.m....#", "#...@mu...#", "#..mm.m...#", "#..M......#", "###########"];
  for (const skill of ["shove", "windblade"]) for (const kind of ["foe", "mid", "lord", "boss"]) for (const dir of DIRECTIONS) {
    const s = field(rows, { kind, skill });
    for (const view of skillReach(s, 0, dir).pushes ?? []) {
      const next = structuredClone(s);
      const m = /** @type {Monster} */ (next.monsters.find((o) => o.id === view.foe.id));
      heroPush(next, createRng(1), m, skillById(skill));
      assert.deepEqual({ x: m.x, y: m.y }, view.to, `${skill} ${kind} ${dir}`);
      assert.deepEqual(next.events.flatMap((e) => (e.kind === "crash" ? [e.into] : [])), view.into ? [view.into] : []);
    }
  }
  const s = field(rows);
  const views = skillReach(s, 0).pushes ?? [];
  assert.equal(views.length, 5);
  assert.deepEqual([...new Set(views.map((v) => v.into))].sort(), ["ally", "foe", "wall"].filter((k) => views.some((v) => v.into === k)).concat(views.some((v) => !v.into) ? [/** @type {any} */ (null)] : []).sort());
  assert.deepEqual(skillReach(field(LONG, { kind: "mid", skill: "windblade" }), 0).pushes?.map((v) => v.fixed), [true]);
  assert.deepEqual(skillReach(field(LONG, { kind: "boss", more: { locked: true } }), 0).pushes?.map((v) => v.fixed), [true]);
});

test("使う前の表示は、化けた敵がいることも、影が影であることも知らせない", () => {
  const s = field(["########", "#@m.u..#", "########"]);
  const view = () => pushViews(s, "shove", [s.monsters[0]])[0];
  assert.deepEqual([view().to.x, view().into], [3, "foe"]);
  s.monsters[1].shade = true;
  assert.equal(view().into, "foe");
  s.monsters[1] = { ...s.monsters[1], shade: undefined, disguised: true };
  assert.deepEqual([view().to.x, view().into], [5, null]);
});

test("壁当ては、突き飛ばしか風きり刃を持つときだけ候補に出る", () => {
  const weight = (/** @type {string[]} */ ids) => offerWeight({ skills: ids.map((id) => ({ id, cd: 0 })), passives: [] }, "slam");
  assert.deepEqual([weight([]), weight(["venomstab", "flamethrust"])], [0, 0]);
  assert.ok(weight(["shove"]) > 0 && weight(["windblade"]) > 0);
});

test("自動プレイは、ぶつかる向きがあればそれを選び、なければ選ばない。途中セーブも読める", () => {
  assert.equal(slamSkill(field(LONG)), null);
  const s = field(["#######", "#.@m..#", "#.mu..#", "#######"]);
  const pick = slamSkill(s);
  assert.ok(pick?.type === "skill" && pick.dir);
  assert.equal(skillReach(s, 0, pick.dir).pushes?.[0].into, "wall");
  const next = reduce({ ...s, rngState: 3 }, pick);
  assert.notEqual(next, s);
  const old = createGame(3);
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(old))));
  old.player.passives = ["slam"];
  const m = old.monsters[0];
  addAilment(m, "burn", 0, "slam", 1, 3);
  heroPush(old, createRng(1), m, skillById("shove"));
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(old))));
});
