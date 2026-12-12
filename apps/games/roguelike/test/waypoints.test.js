// 広く複雑なマップと、道しるべ（GD 53 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { createGame, reduce } from "../src/core/reduce.js";
import { generateDungeon } from "../src/core/dungeon.js";
import { planLinks } from "../src/core/corridors.js";
import { walkDistances } from "../src/core/midboss-place.js";
import { warpBlocked } from "../src/core/waypoints.js";
import { isSavedGame } from "../src/core/save.js";
import { roomAt } from "../src/core/vision.js";
import { cellNames } from "../src/ui/cell-names.js";
import { layoutFor, TILE } from "../src/data/dungeon.js";
import { FLOORS, WAYPOINTS } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

test("つなぎ方: 木で全部がつながり、ほかに回り道がある", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const rng = createRng(seed);
    const points = Array.from({ length: 12 }, () => ({ x: rng.int(0, 60), y: rng.int(0, 40) }));
    const { tree, loops } = planLinks(rng, points);
    assert.equal(tree.length, points.length - 1);
    assert.ok(loops.length >= 2);
    const seen = new Set([0]);
    for (let i = 0; i < points.length; i++) for (const e of tree) if (seen.has(e.a) || seen.has(e.b)) { seen.add(e.a); seen.add(e.b); }
    assert.equal(seen.size, points.length);
  }
});

test("行き止まりの奥は部屋の外にあり、アイテムが置かれる", () => {
  let nooks = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const map = generateDungeon(createRng(seed), layoutFor(2));
    for (const p of map.nooks ?? []) {
      assert.equal(map.tiles[p.y * map.width + p.x], TILE.floor);
      assert.equal(roomAt(map, p), null);
    }
    const s = createGame(seed, { startFloor: 2 });
    for (const p of s.map.nooks ?? []) { nooks += 1; assert.ok(s.items.some((it) => it.x === p.x && it.y === p.y), `シード ${seed}`); }
  }
  assert.ok(nooks > 40, `行き止まり ${nooks}`);
});

test("道しるべは各階に 2 つ。始めの場所・階段・おたがいから離れ、大物の部屋にもアイテムの上にもない", () => {
  for (let seed = 1; seed <= 40; seed++) for (let floor = 1; floor <= FLOORS.last; floor++) {
    const s = createGame(seed, { startFloor: floor });
    const label = `シード ${seed} ${floor}F`;
    const list = s.waypoints ?? [];
    assert.equal(list.length, WAYPOINTS.count, label);
    const stairs = s.map.tiles.indexOf(TILE.stairs);
    for (const w of list) {
      const i = w.y * s.map.width + w.x;
      assert.equal(w.lit, false);
      assert.equal(s.map.tiles[i], TILE.floor, label);
      assert.ok(!s.items.some((it) => it.x === w.x && it.y === w.y), label);
      for (const r of [s.midRoom, s.bossRoom]) assert.ok(!r || !roomAt({ ...s.map, rooms: [r] }, w), label);
      const dist = walkDistances(s.map, w);
      const far = [s.player, ...list.filter((o) => o !== w)].map((p) => dist[p.y * s.map.width + p.x]);
      if (stairs >= 0) far.push(dist[stairs]);
      assert.ok(Math.min(...far) >= 12, `${label}: 道のり ${far}`);
    }
  }
});

/** 部屋 2 つを通路でつないだ所。道しるべは両端 */
function pair() {
  const rows = ["######################", "#@....##########.....#", "#.....................#".slice(0, 21) + "#", "#.....##########.....#", "######################"];
  const s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 5, h: 3 }, { x: 16, y: 1, w: 5, h: 3 }] });
  s.waypoints = [{ x: 2, y: 1, lit: false }, { x: 18, y: 2, lit: false }];
  return s;
}

test("乗ると灯り、周りの地図が開く。灯していないもの・今いる所へは飛べない", () => {
  const s = pair();
  assert.ok(warpBlocked(s, 0));
  const on = reduce(s, { type: "move", dir: "e" });
  assert.deepEqual(on.waypoints?.map((w) => w.lit), [true, false]);
  assert.deepEqual(s.waypoints?.map((w) => w.lit), [false, false], "元の state は変わらない");
  assert.ok(on.events.some((e) => e.kind === "waypoint" && e.index === 0));
  assert.equal(on.seen[2 * 22 + 12], 1, "通路の先も開く");
  assert.equal(on.seen[2 * 22 + 18], 0, "遠くは開かない");
  assert.match(cellNames(on, { x: 2, y: 1 }).join(), /道しるべ 1/);
  for (const index of [0, 1, 5]) {
    const no = reduce(on, { type: "warp", index });
    assert.equal(no.turn, on.turn, "ターンを使わない");
    assert.equal(no.player.x, on.player.x);
  }
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(createGame(3)))));
});

test("灯した道しるべへ仲間ごと飛ぶ。敵が見えている間と足止め中は飛べない", () => {
  const base = pair();
  const ally = fromAscii(["M"]).allies[0];
  const s = { ...base, waypoints: base.waypoints?.map((w) => ({ ...w, lit: true })), allies: [{ ...ally, x: 3, y: 3 }] };
  const there = reduce(s, { type: "warp", index: 1 });
  assert.deepEqual([there.player.x, there.player.y], [18, 2]);
  assert.equal(there.turn, s.turn + 1);
  assert.ok(there.allies[0].x >= 16, "仲間も来る");
  let t = there;
  for (let i = 0; i < 5; i++) t = reduce(t, { type: "wait" });
  assert.ok(t.allies[0].x >= 16, "仲間は元の場所へ戻らない");
  const foe = { ...fromAscii(["m"]).monsters[0], x: 5, y: 3 };
  assert.match(warpBlocked({ ...s, monsters: [foe] }, 1) ?? "", /敵/);
  assert.equal(warpBlocked({ ...s, monsters: [{ ...foe, x: 20 }] }, 1), null);
  assert.match(warpBlocked({ ...s, player: { ...s.player, ail: { ...s.player.ail, bind: 2 } } }, 1) ?? "", /足止め/);
});
