import { test } from "node:test";
import assert from "node:assert/strict";
import { chebyshev } from "@kit/grid";
import { createGame, reduce } from "../src/core/reduce.js";
import { TILE } from "../src/data/dungeon.js";
import { ALLY } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/**
 * 敵からの被害を受けないように HP を戻す。
 * @param {GameState} s
 */
const heal = (s) => ({ ...s, player: { ...s.player, hp: 999 } });

test("追従: プレイヤーが通路を歩いても、毎ターン 2 マス以内についてくる", () => {
  let s = fromAscii(["##########################", "#M@.......................#", "##########################"]);
  for (let i = 0; i < 22; i++) {
    s = reduce(s, { type: "move", dir: "e" });
    assert.ok(chebyshev(s.allies[0], s.player) <= ALLY.keepDistance, `${i} 歩目: ${s.allies[0].x} / ${s.player.x}`);
  }
});

test("追従: 部屋を斜めや折り返しで歩いても 2 マス以内", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 10, h: 6 }] };
  let s = fromAscii([
    "############",
    "#MU@.......#",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "#..........#",
    "############",
  ], room);
  const route = ["se", "se", "se", "e", "e", "ne", "ne", "e", "e", "s", "s", "s", "w", "w", "w", "w", "nw", "n"];
  for (const dir of route) {
    s = reduce(s, { type: "move", dir: /** @type {import("@kit/grid").Dir} */ (dir) });
    for (const a of s.allies) assert.ok(chebyshev(a, s.player) <= ALLY.keepDistance, `${dir}: ${a.x},${a.y} / ${s.player.x},${s.player.y}`);
  }
});

test("仲間は 3 マス以内の見えている敵に近づいて攻撃し、倒せば倒した数に入る", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };
  let s = fromAscii(["#########", "#.......#", "#@M..m..#", "#.......#", "#########"], { ...room, level: 6 });
  let hit = false;
  for (let i = 0; i < 40 && s.monsters.length > 0; i++) {
    s = heal(reduce(s, { type: "wait" }));
    if (s.log.some((l) => l.startsWith("モコリの攻撃。モコリに"))) hit = true;
  }
  assert.ok(hit, "仲間の攻撃のログ");
  assert.equal(s.monsters.length, 0);
  assert.equal(s.kills, 1);
});

test("3 マスより遠い敵には向かわず、プレイヤーのそばにとどまる", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 11, h: 1 }] };
  const s = fromAscii(["#############", "#@M........k#", "#############"], room);
  const after = reduce(s, { type: "wait" });
  assert.equal(after.allies[0].x, 2, "仲間は動かない");
});

test("敵は見えている最も近い相手（仲間）を攻撃し、HP 0 の仲間は冒険から離れる", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };
  let s = fromAscii(["#########", "#@......#", "#....Mk.#", "#.......#", "#########"], { ...room, level: 8 });
  s = { ...s, allies: s.allies.map((a) => ({ ...a, hp: 1, level: 1 })) };
  for (let i = 0; i < 20 && s.allies.length > 0; i++) s = heal(reduce(s, { type: "wait" }));
  assert.equal(s.allies.length, 0);
  assert.ok(s.log.some((l) => l.includes("冒険から離れていった")));
  assert.equal(s.status, "playing");
});

test("仲間がいても同じ state と action からは同じ結果", () => {
  const s = fromAscii(["#########", "#.......#", "#@MU.mk.#", "#.......#", "#########"], { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] });
  let a = s;
  let b = s;
  for (let i = 0; i < 15; i++) { a = reduce(a, { type: "wait" }); b = reduce(b, { type: "wait" }); }
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
});

test("追従: 離れた仲間は最短経路で 3 マス以内に戻る", () => {
  const room = { rooms: [{ x: 1, y: 1, w: 12, h: 5 }] };
  let s = fromAscii([
    "##############",
    "#M...........#",
    "#............#",
    "#......@.....#",
    "#............#",
    "#............#",
    "##############",
  ], room);
  assert.ok(chebyshev(s.allies[0], s.player) > ALLY.keepDistance);
  for (let i = 0; i < 4; i++) s = reduce(s, { type: "wait" });
  assert.ok(chebyshev(s.allies[0], s.player) <= ALLY.keepDistance);
  assert.equal(s.allies[0].x, 4, "最短（6 → 3 マス）で 3 歩");
});

test("通路では後ろに一列で並ぶ（1 体目はプレイヤーのすぐ後ろ、以降はその後ろ）", () => {
  let s = fromAscii(["##################", "#.@...............#", "#.MUK.............#", "##################"]);
  for (let i = 0; i < 8; i++) s = reduce(s, { type: "move", dir: "e" });
  const p = s.player;
  assert.deepEqual(s.allies.map((a) => [a.x, a.y]), [[p.x - 1, p.y], [p.x - 2, p.y], [p.x - 3, p.y]]);
});

test("ワープ: プレイヤーから 8 マス以上離れると、そのターンの終わりに近くへ来る（ログに出す）", () => {
  const s = fromAscii(["################", "#@.........#.#M#", "################"], { rooms: [{ x: 1, y: 1, w: 10, h: 1 }] });
  assert.ok(chebyshev(s.allies[0], s.player) >= ALLY.warpDistance);
  const after = reduce(s, { type: "wait" });
  assert.ok(chebyshev(after.allies[0], after.player) <= ALLY.placeRadius);
  assert.match(after.log.at(-1) ?? "", /追いついてきた/);
});

test("ワープ: 見えない状態が 3 ターン続くと近くへ来る。3 マス以内なら見えなくても数えない", () => {
  const s = fromAscii(["##########", "#@....#M##", "##########"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
  let t = s;
  for (let i = 1; i < ALLY.warpHiddenTurns; i++) {
    t = reduce(t, { type: "wait" });
    assert.deepEqual([t.allies[0].x, t.allies[0].y], [7, 1], `${i} ターン目はまだ`);
  }
  t = reduce(t, { type: "wait" });
  assert.ok(chebyshev(t.allies[0], t.player) <= ALLY.placeRadius);

  let col = fromAscii(["############", "#.@.........#", "#.MUK.......#", "############"]);
  for (let i = 0; i < 6; i++) col = reduce(col, { type: "move", dir: "e" });
  assert.ok(col.allies.every((a) => a.hidden === 0), "一列の仲間は数えない");
  assert.ok(!col.log.some((l) => l.includes("追いついてきた")));
});

test("階段: どこにいても全員一緒に次の階へ行き、プレイヤーの近くに立つ", () => {
  let s = createGame(21);
  const i = s.map.tiles.indexOf(TILE.stairs);
  const p = { x: i % s.map.width, y: Math.floor(i / s.map.width) };
  const far = fromAscii(["#####", "#MUK#", "#####"]).allies.map((a, n) => ({ ...a, x: n, y: 0, hidden: 2 }));
  s = { ...s, player: { ...s.player, ...p }, allies: far };
  const next = reduce(s, { type: "descend" });
  assert.equal(next.floor, 2);
  assert.equal(next.allies.length, 3);
  for (const a of next.allies) {
    assert.ok(chebyshev(a, next.player) <= ALLY.placeRadius);
    assert.equal(a.hidden, 0);
  }
});
