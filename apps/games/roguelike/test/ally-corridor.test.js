// 通路でタンクの後ろの仲間も戦う（GD 224 章）: タンクが道をあける、曲がった列の援護。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack } from "../src/core/actions.js";
import { allyTurn } from "../src/core/ai.js";
import { stepAside } from "../src/core/ally-fight.js";
import { chainSupport } from "../src/core/ally-support.js";
import { reduce } from "../src/core/reduce.js";
import { ALLY_MOVE } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 通路の出口でタンク（M）が敵と戦い、後ろに U・K が並ぶ */
const EXIT = ["#######", "#.@...#", "##.k..#", "##Mm..#", "##U####", "##K####", "##.####", "#######"];
const ROOM = [{ x: 2, y: 1, w: 4, h: 3 }];
/** 曲がった通路。前後は空いていない。敵を攻撃できるのは先頭の M だけ */
const BENT = ["######", "#kM###", "##UK##", "###@##", "######"];

/**
 * 敵は動かない硬い敵、全員が倒れない state。M がタンク、ほかはアタッカー。
 * @param {string[]} rows
 * @param {{ x: number, y: number, w: number, h: number }[]} [rooms]
 */
function scene(rows, rooms = []) {
  const s = fromAscii(rows, { rooms });
  for (const m of s.monsters) Object.assign(m, { level: 30, hp: 9999, sleep: 999 });
  for (const a of s.allies) a.role = a.species === "mokori" ? "tank" : "attacker";
  s.player.hp = 999;
  return s;
}

function exit() {
  const s = scene(EXIT, ROOM);
  s.trail = [2, 3, 4, 5].map((y) => ({ x: 2, y }));
  return s;
}

/** @param {GameState} s */
const attackers = (s) => new Set(s.events.flatMap((e) => (e.kind === "attack" && e.attacker !== "player" ? [e.attacker] : [])));
/** @param {GameState} s @param {number} i */
const act = (s, i) => allyTurn(s, createRng(7), s.allies[i], i);
/** @param {GameState} s */
const cells = (s) => s.allies.map((a) => [a.x, a.y]);

test("通路の出口: タンクが道をあけ、3 ターン以内に 3 体とも戦い、落ち着いたら場所を変えず毎ターン攻撃する", () => {
  let s = exit();
  const fought = new Set();
  for (let i = 0; i < 3; i++) {
    s = reduce(s, { type: "wait" });
    for (const id of attackers(s)) fought.add(id);
  }
  assert.equal(fought.size, 3);
  const settled = cells(s);
  for (let i = 0; i < 8; i++) {
    s = reduce(s, { type: "wait" });
    assert.deepEqual(cells(s), settled);
    assert.equal(attackers(s).size, 3);
  }
});

test("タンクは、よけると攻撃できなくなるとき・よける先が危険なとき・足止め中は動かない", () => {
  const s = exit();
  assert.deepEqual(stepAside(s, s.allies[0]), { x: 2, y: 2 }, "前提: ふだんはよける");
  const away = exit();
  away.monsters = away.monsters.slice(1).map((m) => ({ ...m, x: 3, y: 3 }));
  away.map.tiles[2 * 7 + 3] = away.map.tiles[0]; // (3,2) を壁にすると、(2,2) からは角を挟む
  assert.equal(stepAside(away, away.allies[0]), null, "攻撃できなくなる");
  const danger = exit();
  danger.monsters[0].omen = /** @type {any} */ ({ cells: [{ x: 2, y: 2 }], turn: danger.turn });
  assert.equal(stepAside(danger, danger.allies[0]), null, "予告の範囲");
  const bound = exit();
  bound.allies[0].ail.bind = 3;
  assert.equal(stepAside(bound, bound.allies[0]), null, "足止め");
});

test("入口のタンクは、主人公から離れて追従に切り替わった仲間にも道をあける。後ろに誰もいなければ動かない", () => {
  const rows = ["##########", "####.....#", "#.UMk..@.#", "####.....#", "##########"];
  const s = scene(rows, [{ x: 4, y: 1, w: 5, h: 3 }]);
  const step = stepAside(s, s.allies.find((a) => a.role === "tank") ?? s.allies[0]);
  assert.equal(step, null, "部屋の中へは角を挟むので入れない");
  const open = scene(["##########", "####k....#", "#.UM...@.#", "####.....#", "##########"], [{ x: 4, y: 1, w: 5, h: 3 }]);
  const tank = open.allies[1];
  assert.deepEqual(stepAside(open, tank), { x: 4, y: 2 });
  open.allies = [tank];
  assert.equal(stepAside(open, tank), null);
});

test("曲がった通路: 前後が空いていなくても、後ろの 2 体が 1 体越し 70%・2 体越し 50% で援護する", () => {
  for (const [i, rate] of [[1, 0.7], [2, 0.5]]) {
    const s = scene(BENT);
    for (const m of s.monsters) m.level = 1;
    for (const a of s.allies) a.level = 10;
    const ref = structuredClone(s);
    allyAttack(ref, createRng(7), ref.allies[i], 0, ALLY_MOVE.supportRate * rate);
    assert.equal(act(s, i), "acted");
    assert.deepEqual(s.events, ref.events, "演出の事実は今の援護と同じ");
    assert.deepEqual(s.log, ref.log);
    assert.ok(s.events.some((e) => e.kind === "attack" && e.allySupport));
  }
});

test("曲がった列の援護: 3 体越し・壁の角を挟む並び・攻撃で覚める眠りの敵には届かない", () => {
  const far = scene(["######", "#kM###", "##UK##", "###H##", "###@##", "######"]);
  assert.ok(chainSupport(far, far.allies[2]));
  assert.equal(chainSupport(far, far.allies[3]), null, "3 体越し");
  const asleep = scene(BENT);
  asleep.monsters[0].ail.sleep = 5;
  assert.equal(chainSupport(asleep, asleep.allies[1]), null);
});

test("ついてきての仲間・眠っている仲間・部屋の中の仲間は、曲がった列の援護をしない", () => {
  const follow = scene(BENT);
  follow.allies[1].tactic = "follow";
  act(follow, 1);
  assert.equal(attackers(follow).size, 0);
  const asleep = scene(BENT);
  asleep.allies[1].ail.sleep = 3;
  act(asleep, 1);
  assert.equal(attackers(asleep).size, 0);
  const inside = scene(BENT, [{ x: 1, y: 1, w: 4, h: 3 }]);
  act(inside, 1);
  assert.equal(attackers(inside).size, 0);
});

test("主人公から離れて追従に切り替わった仲間も、動けなければ援護する。撤退中はしない", () => {
  const s = exit();
  assert.equal(act(s, 2), "acted", "主人公から 4 マス");
  assert.deepEqual([...attackers(s)], [s.allies[2].id]);
  const flee = exit();
  flee.retreat.turns = 2;
  act(flee, 2);
  assert.equal(attackers(flee).size, 0);
});

test("前に出て攻撃できるなら、通路で援護を続けずに前へ出る。足止め中はその場で援護する", () => {
  const rows = ["#######", "###k..#", "##@...#", "#U#####", "#######"];
  assert.equal(chainSupport(scene(rows), scene(rows).allies[0]), null, "角を挟む味方はたどらない");
  const line = ["########", "###....#", "#U@k...#", "#......#", "########"];
  const s = scene(line, [{ x: 3, y: 1, w: 4, h: 3 }]);
  assert.equal(act(s, 0), "moved");
  const bound = scene(line, [{ x: 3, y: 1, w: 4, h: 3 }]);
  bound.allies[0].ail.bind = 3;
  assert.equal(act(bound, 0), "acted");
});
