import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { reduce } from "../src/core/reduce.js";
import { allyMode, nextTactic } from "../src/core/tactics.js";
import { allyPower } from "../src/core/effective.js";
import { ALLY_TACTICS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const corridor = { rooms: [{ x: 1, y: 1, w: 18, h: 1 }] };
const retreatLog = "仲間が後に続いた。";
/** 眠らせて動かない敵にする @param {GameState} s */
const sleepFoes = (s) => { for (const m of s.monsters) m.sleep = 99; return s; };

test("撤退: 敵から 1 歩遠ざかるとすぐ撤退モード（2 ターン）。ログは入ったときだけ 1 回", () => {
  let s = sleepFoes(fromAscii(["####################", "#m...@M............#", "####################"], corridor));
  s = reduce(s, { type: "move", dir: "e" });
  assert.equal(s.retreat.turns, ALLY_TACTICS.retreatTurns - 1, "入ったターンの終わりに 1 減る");
  assert.equal(s.log.filter((l) => l === retreatLog).length, 1);
  s = reduce(s, { type: "move", dir: "e" });
  assert.equal(s.retreat.turns, ALLY_TACTICS.retreatTurns - 1, "遠ざかり続ける間は延びる");
  assert.equal(s.log.filter((l) => l === retreatLog).length, 1, "続けている間はログを出さない");
  for (let i = 0; i < ALLY_TACTICS.retreatTurns - 1; i++) s = reduce(s, { type: "wait" });
  assert.equal(s.retreat.turns, 0, "時間で抜ける");
});

test("撤退: 敵に近づく・足踏み・敵がいない・遠くの敵では入らない", () => {
  const rows = (/** @type {string} */ r) => sleepFoes(fromAscii(["####################", r, "####################"], corridor));
  assert.equal(reduce(rows("#m...@M............#"), { type: "wait" }).retreat.turns, 0);
  assert.equal(reduce(rows("#m..M@.............#"), { type: "move", dir: "w" }).retreat.turns, 0);
  assert.equal(reduce(rows("#....@M............#"), { type: "move", dir: "e" }).retreat.turns, 0);
  assert.equal(reduce(rows("#m........@M.......#"), { type: "move", dir: "e" }).retreat.turns, 0, "engageRange より遠い");
});

test("撤退: 主人公が攻撃するか敵に近づくと、すぐ戦いに戻る", () => {
  const s = sleepFoes(fromAscii(["####################", "#....m@M...........#", "####################"], corridor));
  s.monsters[0].hp = 999;
  s.retreat = { streak: 1, turns: 4 };
  assert.equal(reduce(s, { type: "attack", dir: "w" }).retreat.turns, 0);
  const away = reduce(s, { type: "move", dir: "e" });
  assert.ok(away.retreat.turns > 0);
  assert.equal(reduce(away, { type: "move", dir: "w" }).retreat.turns, 0);
});

test("撤退: 敵と戦っている仲間は主人公が 1 歩引いたターンから敵を離れ、引き続ける間は敵の隣へ戻らない。主人公が立ち止まれば、まもなく戦いに戻る", () => {
  const hall = { rooms: [{ x: 1, y: 1, w: 12, h: 5 }] };
  let s = sleepFoes(fromAscii(["##############", "#............#", "#...M........#", "#..m@........#", "#...U........#", "#............#", "##############"], hall));
  s.monsters[0].hp = 999;
  const gap = () => Math.min(...s.allies.map((a) => chebyshev(a, s.monsters[0])));
  s = reduce(s, { type: "move", dir: "e" });
  assert.ok(gap() >= 2, "引いたターンに敵の隣を離れる");
  s = reduce(s, { type: "wait" });
  assert.ok(gap() >= 2, "次のターンまでは離れている");
  s = reduce(s, { type: "move", dir: "e" });
  for (let i = 0; i < 2; i++) {
    s = reduce(s, { type: "move", dir: "e" });
    assert.ok(s.allies.every((a) => chebyshev(a, s.player) <= ALLY_TACTICS.retreatGap), "主人公のそばについてくる");
  }
  assert.equal(s.monsters[0].hp, 999, "その間は攻撃しない");
  let near = reduce(sleepFoes(fromAscii(["##############", "#............#", "#...M........#", "#..m@........#", "#...U........#", "#............#", "##############"], hall)), { type: "move", dir: "e" });
  near.monsters[0].hp = 999;
  for (let i = 0; i < 4; i++) near = reduce(near, { type: "wait" });
  assert.ok(near.monsters[0].hp < 999, "立ち止まれば戦いに戻る");
});

test("撤退モード中、いっしょに戦う仲間は隣の敵を攻撃せずに付いていく。道をふさがれたら攻撃する", () => {
  const s = sleepFoes(fromAscii(["####################", "#....mM@...........#", "####################"], corridor));
  s.retreat = { streak: 0, turns: 3 };
  const hp = s.monsters[0].hp;
  const after = reduce(s, { type: "move", dir: "e" });
  assert.equal(after.allies[0].x, 7, "付いていく");
  assert.equal(after.monsters[0].hp, hp, "攻撃しない");
  const blocked = sleepFoes(fromAscii(["#####", "#@#.#", "#M#.#", "#m..#", "#####"], { rooms: [] }));
  blocked.player = { ...blocked.player, x: 3, y: 1 };
  blocked.trail = [{ x: 2, y: 3 }];
  blocked.retreat = { streak: 0, turns: 3 };
  const hit = reduce(blocked, { type: "wait" });
  assert.equal(hit.allies[0].y, 2);
  assert.ok(hit.monsters.length === 0 || hit.monsters[0].hp < blocked.monsters[0].hp, "ふさがれていれば攻撃する");
});

test("離れたら追従を優先: 主人公から farDistance 以上離れた仲間は、隣に敵がいても主人公を追う", () => {
  const s = sleepFoes(fromAscii(["####################", "#@.....Mm..........#", "####################"], corridor));
  assert.ok(chebyshev(s.allies[0], s.player) >= ALLY_TACTICS.farDistance);
  assert.equal(allyMode(s, s.allies[0]), "follow");
  const after = reduce(s, { type: "wait" });
  assert.equal(after.monsters[0].hp, s.monsters[0].hp);
  s.allies[0].tactic = "free";
  assert.equal(allyMode(s, s.allies[0]), "fight", "自由に戦うなら離れても戦う");
});

test("HP が lowHpRatio を切った仲間は、回復スキルがあれば先に使い、なければ主人公の後ろへ下がる", () => {
  const s = sleepFoes(fromAscii(["####################", "#....@.Mm..........#", "####################"], corridor));
  const a = s.allies[0];
  a.hp = Math.floor(allyPower(a).hp * ALLY_TACTICS.lowHpRatio) - 1;
  assert.equal(allyMode(s, a), "fallBack");
  const back = reduce(s, { type: "wait" });
  assert.equal(back.allies[0].x, 6, "後ろ（主人公のそば）へ下がる");
  assert.equal(back.monsters[0].hp, s.monsters[0].hp, "攻撃しない");
  const healer = structuredClone(s);
  healer.allies[0].skills = [{ id: "soothe", cd: 0 }];
  const healed = reduce(healer, { type: "wait" });
  assert.ok(healed.allies[0].hp > a.hp, "回復した");
  assert.equal(healed.allies[0].x, 7, "回復したターンは動かない");
});

test("作戦: ついてきては攻撃しない、自由に戦うは主人公から離れても敵を追う、切り替えはターンを使わずログに出る", () => {
  const s = fromAscii(["####################", "#@M m..............#", "####################"], corridor);
  s.monsters[0].sleep = 99;
  const follow = reduce(s, { type: "tactic", id: s.allies[0].id, tactic: "follow" });
  assert.equal(follow.turn, 0);
  assert.equal(follow.allies[0].tactic, "follow");
  assert.match(follow.log.at(-1) ?? "", /作戦: ついてきて/);
  let f = follow;
  for (let i = 0; i < 4; i++) f = reduce(f, { type: "wait" });
  assert.equal(f.monsters[0].hp, s.monsters[0].hp, "ついてきては攻撃しない");
  const far = fromAscii(["####################", "#@M....m...........#", "####################"], corridor);
  far.monsters[0].sleep = 99;
  const free = reduce(far, { type: "tactic", id: null, tactic: "free" });
  assert.match(free.log.at(-1) ?? "", /全員の作戦: 自由に戦う/);
  let g = free;
  for (let i = 0; i < 6; i++) g = reduce(g, { type: "wait" });
  assert.ok(chebyshev(g.allies[0], g.player) > 4, "自由に戦うは離れて追う");
  let t = far;
  for (let i = 0; i < 6; i++) t = reduce(t, { type: "wait" });
  assert.ok(chebyshev(t.allies[0], t.player) <= 4, "いっしょに戦うは主人公から離れすぎない");
  assert.equal(reduce(s, { type: "tactic", id: 999, tactic: "free" }), s, "いない仲間は何もしない");
  assert.equal(nextTactic("together"), "follow");
  assert.equal(nextTactic("free"), "together");
});
