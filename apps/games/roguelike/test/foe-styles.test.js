// 固有の戦い方を持つ 6 種（P48。GD 164 章）。種族が data/monsters.js に登録されるまでは飛ばす。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack, enemyAttack, playerAttack } from "../src/core/actions.js";
import { enemyTurn } from "../src/core/ai.js";
import { allyStyleTurn } from "../src/core/ally-styles.js";
import { shareHit, styleOf } from "../src/core/foe-guard.js";
import { leaveSlime, stickFoe, tickStyles } from "../src/core/foe-styles.js";
import { stepOnMarks } from "../src/core/midboss-guard.js";
import { monsterStats, speciesForFloor } from "../src/core/monster.js";
import { reduce } from "../src/core/reduce.js";
import { isSavedGame } from "../src/core/save.js";
import { strikeWith } from "../src/core/skill-strike.js";
import { SPECIES } from "../src/data/monsters.js";
import { ALLY_STYLES, FOE_STYLES, NEWCOMER2_SPECIES } from "../src/data/newcomers2.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { themesForFloor } from "../src/data/themes/index.js";
import { fromAscii } from "./helpers.js";

const skip = SPECIES.some((s) => s.id === "tsuppashiri") ? false : "絵が入って登録されるまで待つ";

/**
 * 図の m を種族 foe に、M を種族 ally にした盤面。HP は満タン、主人公は丈夫。
 * @param {string[]} rows @param {string} foe @param {string} [ally]
 */
function scene(rows, foe, ally = "mokori") {
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] });
  s.monsters.forEach((m, i) => { if (i === 0) m.species = foe; m.hp = monsterStats(m).hp; });
  for (const a of s.allies) { a.species = ally; a.hp = monsterStats(a).hp; }
  s.player.hp = 500;
  s.nextId = 50;
  return s;
}
/** 敵の番だけを 1 ターン進める @param {import("../src/core/reduce.js").GameState} s @param {number} [seed] */
function foes(s, seed = 1) {
  for (const m of s.monsters.slice()) if (s.monsters.includes(m)) enemyTurn(s, createRng(seed), m);
  tickStyles(s);
  s.turn += 1;
}
const kinds = (/** @type {import("../src/core/reduce.js").GameState} */ s) => s.events.map((e) => e.kind);

test("6 種とも、出る階のすべてで住みかの景色に出る", { skip }, () => {
  for (const s of NEWCOMER2_SPECIES) {
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => s.themes?.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) { used.add(t.id); assert.ok(speciesForFloor(f, t.id).includes(s.id)); }
    }
    assert.equal(used.size, s.themes?.length, s.id);
  }
});

test("ぬし・中ボスとして出た敵は固有の戦い方をしない。仲間は使う", { skip }, () => {
  const s = scene(["######", "#@Mm.#", "######"], "kabaigame", "kabaigame");
  const [m] = s.monsters;
  assert.deepEqual([styleOf(m), styleOf(s.allies[0]), styleOf(s.player)], ["guard", "guard", null]);
  m.nushi = true;
  assert.equal(styleOf(m), null);
  delete m.nushi;
  m.home = { x: m.x, y: m.y };
  assert.equal(styleOf(m), null);
});

test("ツッパシリ: 予告した次のターンに突進する。当たれば手前で止まり、よければ壁にぶつかって 2 ターン動けない", { skip }, () => {
  const rows = ["########", "#......#", "#@...m.#", "#......#", "########"];
  const hit = scene(rows, "tsuppashiri");
  foes(hit);
  assert.deepEqual(hit.monsters[0].omen?.cells.map((c) => c.x), [4, 3, 2, 1]);
  assert.deepEqual([hit.player.hp, hit.monsters[0].x], [500, 5]);
  foes(hit);
  assert.ok(hit.player.hp < 500);
  assert.deepEqual([hit.monsters[0].x, hit.monsters[0].omen, hit.monsters[0].sleep], [2, undefined, 0]);

  const miss = scene(rows, "tsuppashiri");
  foes(miss);
  miss.player.y = 1;
  foes(miss);
  assert.deepEqual([miss.player.hp, miss.monsters[0].x, miss.monsters[0].sleep], [500, 1, FOE_STYLES.dash.stun]);
  assert.ok(kinds(miss).includes("crash"));
});

test("突進と狙撃の予告は、主人公がよけられない一本道ではしない。眠り・押し出しで取りやめになる", { skip }, () => {
  for (const id of ["tsuppashiri", "toomegane"]) {
    const corridor = scene(["########", "#@...m.#", "########"], id);
    foes(corridor);
    assert.equal(corridor.monsters[0].omen, undefined, id);
    const rows = ["########", "#......#", "#@...m.#", "#......#", "########"];
    const slept = scene(rows, id);
    foes(slept);
    slept.monsters[0].ail.sleep = 2;
    foes(slept);
    assert.deepEqual([slept.monsters[0].omen, slept.player.hp], [undefined, 500], id);
    const pushed = scene(rows, id);
    foes(pushed);
    pushed.monsters[0].y = 3;
    foes(pushed);
    assert.deepEqual([pushed.monsters[0].omen, pushed.player.hp], [undefined, 500], id);
  }
});

test("トオメガネ: 射線のいちばん手前の相手だけを撃つ。離れれば当たらない", { skip }, () => {
  const s = scene(["#########", "#.......#", "#@M...m.#", "#.......#", "#########"], "toomegane");
  s.allies[0].hp = 300;
  foes(s);
  foes(s);
  assert.ok(s.allies[0].hp < 300);
  assert.deepEqual([s.player.hp, s.monsters[0].x], [500, 6]);
  const m = scene(["#########", "#.......#", "#@....m.#", "#.......#", "#########"], "toomegane");
  foes(m);
  m.player.y = 1;
  foes(m);
  assert.equal(m.player.hp, 500);
  assert.equal(m.monsters[0].charge, FOE_STYLES.snipe.rest - 1);
});

test("ハゼボウズ: HP が半分で点火し、2 ターン後に敵味方を巻き込んで消える。倒せば爆発しない", { skip }, () => {
  const rows = ["#######", "#.....#", "#.@mm.#", "#.....#", "#######"];
  const s = scene(rows, "hazebozu");
  const [bomb, other] = s.monsters;
  other.sleep = 9;
  foes(s);
  assert.equal(bomb.fuse, undefined);
  bomb.hp = Math.floor(monsterStats(bomb).hp / 2);
  s.player.hp = 500;
  foes(s);
  assert.equal(bomb.fuse, 2);
  foes(s);
  assert.deepEqual([bomb.fuse, s.player.hp, s.monsters.length], [1, 500, 2]);
  const before = { kills: s.kills, exp: s.player.exp };
  other.hp = 500;
  foes(s);
  assert.ok(s.player.hp < 500 && other.hp < 500);
  assert.deepEqual([s.monsters, s.kills, s.player.exp], [[other], before.kills, before.exp]);

  const won = scene(rows, "hazebozu");
  won.monsters[1].sleep = 9;
  won.monsters[0].hp = 1;
  foes(won);
  won.monsters[0].ail.sleep = 1;
  for (let i = 1; i < 30 && won.monsters.length > 1; i++) playerAttack(won, createRng(i), 0);
  assert.deepEqual([won.monsters.length, won.kills], [1, 1]);
  won.player.hp = 500;
  foes(won);
  assert.equal(won.player.hp, 500);
});

test("ネバリマイ: 動いた跡に粘液を残し、踏んだ者の足を止める。仲間の粘液は敵だけを止める。数と時間に限りがある", { skip }, () => {
  const s = scene(["##########", "#@M....mm#", "#........#", "##########"], "nebarimai", "nebarimai");
  const [snail, other] = s.monsters;
  snail.x = 6;
  leaveSlime(s, snail, { x: 7, y: 1 });
  assert.deepEqual(s.marks, [{ kind: "slime", x: 7, y: 1, t: FOE_STYLES.slime.turns }]);
  other.x = 7;
  stickFoe(s, other);
  assert.deepEqual([other.ail.bind, s.marks?.length], [2, 0]);

  s.marks = [{ kind: "slime", x: s.player.x, y: s.player.y, t: 5 }, { kind: "slime", x: s.allies[0].x, y: s.allies[0].y, t: 5 }];
  stepOnMarks(s);
  assert.deepEqual([s.player.ail.bind, s.allies[0].ail.bind, s.marks.length], [2, 0, 1], "ネバリマイは自分たちの粘液で止まらない");

  s.player.ail.bind = 0;
  s.marks = [];
  s.allies[0].y = 2;
  leaveSlime(s, s.allies[0], { x: 2, y: 1 });
  assert.equal(s.marks?.[0].ours, true);
  s.player.x = 2;
  stepOnMarks(s);
  assert.deepEqual([s.player.ail.bind, s.marks?.length], [0, 1]);
  s.player.x = 1;
  for (let x = 1; x <= 8; x++) if (x !== 2) leaveSlime(s, s.allies[0], { x, y: x % 2 ? 2 : 1 });
  assert.ok((s.marks?.length ?? 0) <= FOE_STYLES.slime.max);
  for (let i = 0; i < FOE_STYLES.slime.turns; i++) tickStyles(s);
  assert.deepEqual(s.marks, []);
});

test("ハリカエシ: 構えている 2 ターンは、隣からの攻撃と打撃の技をはね返す。遠距離の技は当たり、そのあとは休む", { skip }, () => {
  const s = scene(["#######", "#@m...#", "#.....#", "#######"], "harikaeshi");
  const [m] = s.monsters;
  const full = m.hp;
  foes(s);
  assert.equal(m.stance, 2);
  playerAttack(s, createRng(1), 0);
  assert.ok(m.hp === full && s.player.hp < 500);
  assert.ok(kinds(s).includes("counter"));
  const hp = s.player.hp;
  strikeWith(s, createRng(1), s.player, m, skillById("rockbreak"), false);
  assert.ok(m.hp === full && s.player.hp < hp);
  foes(s);
  assert.equal(m.stance, 1);
  foes(s);
  assert.deepEqual([m.stance, m.charge], [undefined, FOE_STYLES.stance.rest]);
  m.stance = 2;
  s.player.x = 5;
  for (let i = 1; i < 9 && m.hp === full; i++) strikeWith(s, createRng(i), s.player, m, skillById("needle"), false);
  assert.ok(m.hp < full, "遠距離は届く");
  m.ail.sleep = 2;
  foes(s);
  assert.equal(m.stance, undefined, "眠ると構えが解ける");
});

test("ハリカエシの仲間: 隣の敵に打たれるとやり返し、続けては出ない", { skip }, () => {
  const s = scene(["######", "#@Mm.#", "######"], "mokori", "harikaeshi");
  const [m] = s.monsters;
  const [a] = s.allies;
  m.hp = 500;
  a.hp = 500;
  for (let i = 1; i < 9 && a.hp === 500; i++) enemyAttack(s, createRng(i), m, a);
  const after = m.hp;
  assert.ok(after < 500);
  assert.equal(a.charge, ALLY_STYLES.stance.rest);
  enemyAttack(s, createRng(2), m, a);
  assert.equal(m.hp, after);
});

test("カバイガメ: 隣の味方のダメージを半分引き受ける。離れている・眠っている・かばう者どうしでは働かない", { skip }, () => {
  const s = scene(["#######", "#@.mm.#", "#.....#", "#######"], "kabaigame");
  const [turtle, other] = s.monsters;
  turtle.hp = 100;
  assert.equal(shareHit(s, createRng(1), other, 21, s.player), 11);
  assert.equal(turtle.hp, 90);
  assert.equal(shareHit(s, createRng(1), turtle, 20, s.player), 20);
  turtle.ail.sleep = 2;
  assert.equal(shareHit(s, createRng(1), other, 20, s.player), 20);
  turtle.ail.sleep = 0;
  other.x = 5;
  assert.equal(shareHit(s, createRng(1), other, 20, s.player), 20);
});

test("カバイガメの仲間: 隣の主人公をかばう。HP が少ないとかばわず、かばって倒れることもない", { skip }, () => {
  const s = scene(["######", "#@Mm.#", "######"], "mokori", "kabaigame");
  const [a] = s.allies;
  const max = a.hp;
  assert.equal(shareHit(s, createRng(1), s.player, 10, s.monsters[0]), 5);
  assert.equal(a.hp, max - 5);
  assert.equal(shareHit(s, createRng(1), s.player, 400, s.monsters[0]), 400);
  a.hp = 1;
  assert.equal(shareHit(s, createRng(1), s.player, 4, s.monsters[0]), 4);
  assert.equal(a.hp, 1);
});

test("ツッパシリの仲間: 直線の敵へ突っ込み、壁に叩きつけて動けなくする", { skip }, () => {
  const s = scene(["########", "#M...m.#", "#@.....#", "########"], "mokori", "tsuppashiri");
  const [a] = s.allies;
  const [m] = s.monsters;
  m.hp = 500;
  for (let i = 1; i < 20 && m.hp === 500; i++) { a.charge = 0; a.x = 1; allyStyleTurn(s, createRng(i), a); }
  assert.deepEqual([a.x, m.x, m.sleep, a.charge], [4, 6, ALLY_STYLES.dash.stun, ALLY_STYLES.dash.rest]);
  a.x = 1;
  assert.equal(allyStyleTurn(s, createRng(1), a), false, "クールタイム中");
});

test("トオメガネの仲間: 1 ターン狙ってから撃つ。隣に敵がいれば使わない", { skip }, () => {
  const s = scene(["#########", "#M.....m#", "#@......#", "#########"], "mokori", "toomegane");
  const [a] = s.allies;
  const [m] = s.monsters;
  m.hp = 500;
  assert.equal(allyStyleTurn(s, createRng(1), a), true);
  assert.deepEqual([m.hp, a.charge], [500, undefined]);
  s.turn += 1;
  for (let i = 1; i < 20 && m.hp === 500; i++) { a.charge = 0; a.aim = s.turn - 1; allyStyleTurn(s, createRng(i), a); }
  assert.ok(m.hp < 500);
  a.charge = 0;
  m.x = 2;
  assert.equal(allyStyleTurn(s, createRng(1), a), false);
});

test("ハゼボウズの仲間: 追い込まれると周りの敵を巻き込み、HP を残して眠る", { skip }, () => {
  const s = scene(["######", "#@Mm.#", "#..m.#", "######"], "mokori", "hazebozu");
  const [a] = s.allies;
  for (const m of s.monsters) m.hp = 500;
  assert.equal(allyStyleTurn(s, createRng(1), a), false);
  a.hp = Math.floor(a.hp / 2);
  const { hp } = a;
  assert.equal(allyStyleTurn(s, createRng(3), a), true);
  assert.ok(s.monsters.some((m) => m.hp < 500));
  assert.deepEqual([a.hp, a.ail.sleep, a.charge], [Math.max(1, Math.floor(hp / 2)), ALLY_STYLES.bomb.sleep, ALLY_STYLES.bomb.rest]);
});

test("仲間は構えている敵を打たず、突進の予告から離れる。1 ターン進めても保存できる形のまま", { skip }, () => {
  const s = scene(["########", "#......#", "#@M..m.#", "#......#", "########"], "tsuppashiri");
  s.allies[0].hp = 300;
  s.allies[0].tactic = "follow";
  foes(s);
  const cells = s.monsters[0].omen?.cells ?? [];
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(s))));
  const n = reduce(s, { type: "wait" });
  assert.ok(!cells.some((c) => c.x === n.allies[0].x && c.y === n.allies[0].y));
  assert.equal(n.allies[0].hp, 300);

  const g = scene(["######", "#@Mm.#", "######"], "harikaeshi");
  g.monsters[0].stance = 2;
  const { hp } = g.allies[0];
  const next = reduce(g, { type: "wait" });
  assert.deepEqual([next.allies[0].hp, next.monsters[0].hp], [hp, g.monsters[0].hp]);
  allyAttack(g, createRng(1), g.allies[0], 0);
  assert.ok(!g.allies.includes(g.allies[0]) || g.allies[0].hp < hp, "打てばはね返る");
  assert.ok(!isSavedGame({ ...JSON.parse(JSON.stringify(s)), marks: [{ kind: "slime" }] }));
});
