// 部屋の入口の近くで戦う場面（GD 39 章）: 回り込み、入口で止まらない、後ろの通り道をふさがない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { canStep } from "../src/core/map.js";
import { canHitFrom, isChoke, isDoorway } from "../src/core/ally-fight.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const ROOM = { rooms: [{ x: 5, y: 1, w: 6, h: 5 }] };
const STUCK = "仲間が敵に近づけない";

/**
 * 敵は眠った硬い敵、全員が倒れない state。
 * @param {string[]} rows
 * @param {Parameters<typeof fromAscii>[1]} [options]
 */
function scene(rows, options = ROOM) {
  const s = fromAscii(rows, options);
  for (const m of s.monsters) Object.assign(m, { level: 30, hp: 9999, sleep: 999 });
  s.player.hp = 999;
  return s;
}

/** @param {GameState} s @param {number} n */
function wait(s, n) {
  for (let i = 0; i < n; i++) s = reduce(s, { type: "wait" });
  return s;
}

/** 主人公が通路から入口（4,3）を通って入ってきた跡を付ける @param {GameState} s */
function walkedIn(s) {
  s.trail = [5, 4, 3, 2, 1].map((x) => ({ x, y: 3 }));
  return s;
}

/** このターンに攻撃した仲間の id @param {GameState} s */
const attackers = (s) => new Set(s.events.flatMap((e) => (e.kind === "attack" && e.attacker !== "player" ? [e.attacker] : [])));

/** 入口（4,3）から一歩入った主人公が、斜め前の敵と戦う。仲間は通路に並ぶ */
const DOOR_FIGHT = [
  "############",
  "#####......#",
  "#####.k....#",
  "#.UM.@.....#",
  "#####......#",
  "#####......#",
  "############",
];

/** DOOR_FIGHT と同じ並びで、敵が主人公から離れている（誰の援護も届かない） */
const DOOR_AWAY = DOOR_FIGHT.map((row, y) => (y === 2 ? "#####...k..#" : row));

/** 入口の内側（5,3）を空けて、そのすぐ下で戦う */
const BESIDE_DOOR = [
  "############",
  "#####......#",
  "#####......#",
  "#KUM.......#",
  "#####@k....#",
  "#####......#",
  "############",
];

test("回り込み: 角を挟んで攻撃できない仲間は、攻撃できる一番近い空きマスへ動いて攻撃する", () => {
  const s = scene([
    "############",
    "#####k.....#",
    "####M......#",
    "#####.@....#",
    "#####......#",
    "#####......#",
    "############",
  ]);
  const [a] = s.allies;
  assert.ok(!canStep(s.map, a, s.monsters[0]), "前提: 角を挟む斜め");
  assert.ok(isDoorway(s, a));
  const one = wait(s, 1);
  assert.deepEqual([one.allies[0].x, one.allies[0].y], [5, 2], "敵の隣で角を挟まないマスへ 1 歩");
  assert.ok(attackers(wait(one, 1)).has(a.id), "次のターンに攻撃する");
});

test("回り込み: 近いマスが埋まっていれば、別の空きマスまで回って攻撃する", () => {
  const s = scene([
    "############",
    "#####......#",
    "#####..k...#",
    "#####.@U...#",
    "#####......#",
    "#####....M.#",
    "############",
  ]);
  const after = wait(s, 6);
  const foes = after.monsters;
  for (const a of after.allies) assert.ok(canHitFrom(after, a, foes), `${a.species} が ${a.x},${a.y} で攻撃できない`);
  assert.equal(attackers(after).size, 2);
});

test("入口で止まらない: 入口から攻撃できても、部屋の中で攻撃できるなら一歩入り、後ろの仲間も攻撃に加わる", () => {
  const s = scene([
    "############",
    "#####......#",
    "#####......#",
    "#.UKM.@....#",
    "#####.k....#",
    "#####......#",
    "############",
  ]);
  const after = wait(s, 10);
  for (const a of after.allies) assert.ok(!isDoorway(after, a), `${a.species} が入口に立っている`);
  assert.equal(attackers(after).size, 3, "3 体とも攻撃している");
});

test("通り道をふさがない: 主人公が入口のすぐ横で戦っていても、通路の仲間は全員入って攻撃する", () => {
  const s = walkedIn(scene(BESIDE_DOOR));
  const after = wait(s, 12);
  assert.equal(attackers(after).size, 3, after.allies.map((a) => `${a.species} ${a.x},${a.y}`).join(" / "));
  for (const a of after.allies) assert.ok(!isDoorway(after, a));
});

test("通り道をふさがない: 攻撃できるマスが埋まっていれば、入口とそのすぐ内側を空けて部屋の中で待つ", () => {
  const s = scene([
    "############",
    "######k#####",
    "#####.@....#",
    "#.UM.......#",
    "#####......#",
    "#####......#",
    "############",
  ]);
  s.trail = [5, 4, 3, 2].map((x) => ({ x, y: 3 }));
  const after = wait(s, 10);
  for (const a of after.allies) assert.ok(!isChoke(after, a), `${a.species} が ${a.x},${a.y} で道をふさいでいる`);
});

test("道をあけたあと、場所をゆずり合い続けない（敵が入口のそばのどこにいても、落ち着いたら毎ターン攻撃する）", () => {
  const at = [[5, 2], [6, 2], [5, 4], [6, 4], [7, 3]]; // 主人公は (6,3)
  for (const [x, y] of at) {
    const rows = ["############", "#####......#", "#####......#", "#KUM..@....#", "#####......#", "#####......#", "############"].map((r) => [...r]);
    rows[y][x] = "k";
    let s = wait(walkedIn(scene(rows.map((r) => r.join("")))), 14);
    const cells = s.allies.map((a) => [a.x, a.y]);
    for (let i = 0; i < 4; i++) {
      s = wait(s, 1);
      assert.deepEqual(s.allies.map((a) => [a.x, a.y]), cells, `敵 ${x},${y}: 動かない`);
      assert.equal(attackers(s).size, 3, `敵 ${x},${y}: 3 体とも攻撃`);
    }
  }
});

test("回り込みの途中で「離れたら追従」に切り替わって行き来しない", () => {
  const s = walkedIn(scene([
    "############",
    "#####......#",
    "#####......#",
    "#KUM.......#",
    "#####...k..#",
    "#####..@...#",
    "############",
  ]));
  assert.equal(attackers(wait(s, 12)).size, 3);
});

test("遠距離スキル: 攻撃できるマスが埋まっていても、届く直線のマスへ動いて味方越しに撃つ", () => {
  const s = scene([
    "############",
    "######k#####",
    "#####.@....#",
    "#.M........#",
    "#####......#",
    "#####......#",
    "############",
  ]);
  s.trail = [5, 4, 3, 2].map((x) => ({ x, y: 3 }));
  s.allies[0].skills = [{ id: "icicle", cd: 0 }];
  let t = s;
  let shot = false;
  for (let i = 0; i < 8 && !shot; i++) {
    t = wait(t, 1);
    shot = t.events.some((e) => e.kind === "attack" && e.attacker === s.allies[0].id) && t.allies[0].skills[0].cd > 0;
  }
  assert.ok(shot, "スキルで撃った");
  assert.ok(!canHitFrom(t, t.allies[0], t.monsters), "隣には行かずに撃っている");
});

test("ログ: 誰も攻撃できない状態が 2 ターン続いたら 1 回だけ出し、解けてまた続いたらもう一度出す", () => {
  const s = scene(DOOR_AWAY); // 主人公が入口のすぐ内側にいるので、仲間は中へ入れない。敵は主人公の隣にいないので援護も届かない
  const count = (/** @type {GameState} */ x) => x.log.filter((l) => l === STUCK).length;
  const one = wait(s, 1);
  assert.equal(count(one), 0, "1 ターン目はまだ");
  const two = wait(one, 1);
  assert.equal(count(two), 1);
  const five = wait(two, 3);
  assert.equal(count(five), 1, "続いている間は 1 回だけ");
  const gone = wait({ ...five, monsters: [] }, 1);
  assert.equal(gone.stuck, 0);
  assert.equal(count(wait({ ...gone, monsters: five.monsters }, 2)), 2);
  assert.deepEqual(JSON.parse(JSON.stringify(five)), five);
});

test("ログ: 仲間がいない・敵が見えないときは出さない", () => {
  const alone = scene(DOOR_FIGHT);
  alone.allies = [];
  assert.ok(!wait(alone, 4).log.includes(STUCK));
  const calm = scene(DOOR_FIGHT);
  calm.monsters = [];
  assert.ok(!wait(calm, 4).log.includes(STUCK));
});
