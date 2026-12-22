// 中ボス部屋をわからないようにする（GD 35.3）: 見る前は部屋の絵も地図もほかの部屋と同じ。化けている間は見たことにならない。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { emptyDex, markMet, updateDex } from "../src/core/dex.js";
import { visibleMonsterAt } from "../src/core/command.js";
import { checkOmen } from "../src/core/tactics.js";
import { drawMap } from "../src/ui/map-view.js";
import { metMidBosses } from "../src/core/objective.js";
import { MAP_VIEW } from "../src/data/view.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 地図に描いたものの記録（色・位置・大きさ） @param {GameState} state @param {boolean} full */
function drawn(state, full) {
  /** @type {string[]} */
  const calls = [];
  const ctx = {
    fillStyle: "", strokeStyle: "", lineWidth: 0, clearRect() {},
    fillRect(/** @type {number[]} */ ...a) { calls.push(`${this.fillStyle} ${a.join(",")}`); },
    strokeText() {}, fillText() {},
    strokeRect(/** @type {number[]} */ ...a) { calls.push(`枠 ${this.strokeStyle} ${a.join(",")}`); },
  };
  drawMap(/** @type {any} */ ({ width: 0, height: 0, getContext: () => ctx }), state, 3, full);
  return calls;
}
/** 中ボスの印の有無（ひし形は何行かに分けて塗る） @param {GameState} s */
const guardians = (s) => [false, true].map((full) => Number(drawn(s, full).some((c) => c.startsWith(`${MAP_VIEW.colors.guardian} `))));

test("見る前: 予兆が出ても、地図には枠も印も出ない（中ボスの部屋の情報があってもなくても同じ絵）", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const s = createGame(seed);
    const boss = s.monsters.find((m) => m.home);
    assert.ok(boss && s.midRoom);
    if (boss.metTurn !== undefined) continue;
    s.seen = s.seen.map(() => 1); // 見通しの紙で地形だけ分かっていても
    for (const full of [false, true]) {
      const items = boss.disguised ? [...s.items, { kind: "herb", x: boss.x, y: boss.y }] : s.items; // 化けているならアイテムの印と同じ
      const plain = drawn({ ...s, items, midRoom: null, omen: false, monsters: s.monsters.filter((m) => m !== boss) }, full);
      assert.deepEqual(drawn({ ...s, omen: true }, full).sort(), plain.sort(), `シード ${seed}`);
    }
  }
});

test("予兆はログに 1 回だけ出る", () => {
  const s = createGame(3, { nearMidboss: true });
  s.omen = false;
  s.log = [];
  checkOmen(s);
  checkOmen(s);
  assert.deepEqual(s.log, ["強い気配がする……"]);
});

/** 部屋に中ボスが 1 体 @param {string} species */
function lair(species) {
  const s = fromAscii(["##########", "#@......m#", "##########"], { rooms: [{ x: 1, y: 1, w: 8, h: 1 }] });
  Object.assign(s.monsters[0], { species, home: { x: 8, y: 1 } });
  return s;
}

test("見たあと: ミニマップと全体マップに印が付き、倒すと消える", () => {
  const s = lair("ashimoguri");
  assert.deepEqual(guardians(s), [0, 0], "まだ見ていない");
  markMet(s);
  assert.deepEqual(metMidBosses(s), s.monsters);
  assert.deepEqual(guardians(s), [1, 1]);
  assert.deepEqual(guardians({ ...s, monsters: [] }), [0, 0]);
});

test("化けている間: 見たことにならず、地図の印もメニューも図鑑の記録も出ない。正体を現すと出る", () => {
  const s = lair("tsuzurabake");
  s.monsters[0].disguised = true;
  markMet(s);
  assert.equal(s.monsters[0].metTurn, undefined);
  assert.deepEqual(guardians(s), [0, 0]);
  assert.equal(visibleMonsterAt(s, { x: 8, y: 1 }), null);
  assert.deepEqual(updateDex(emptyDex(), s, s), emptyDex());
  const shown = structuredClone(s);
  delete shown.monsters[0].disguised;
  shown.turn = 5;
  markMet(shown);
  const dex = updateDex(emptyDex(), s, shown);
  assert.deepEqual([shown.monsters[0].metTurn, dex.bosses.tsuzurabake.met, dex.species.tsuzurabake.seen.normal], [5, 1, 1]);
  assert.deepEqual(guardians(shown), [1, 1]);
});

test("化けた中ボスのマスへ踏み込むと、攻撃しない設定でも正体を現す（1 ターン）", () => {
  const s = lair("tsuzurabake");
  Object.assign(s.monsters[0], { disguised: true, x: 2, home: { x: 2, y: 1 } });
  const next = reduce(s, { type: "move", dir: "e", bump: false });
  assert.deepEqual([next.turn, next.player.x, next.monsters[0].disguised], [1, 1, undefined]);
});
