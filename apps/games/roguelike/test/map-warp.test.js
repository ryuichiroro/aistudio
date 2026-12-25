// 大きい地図の印へのワープ（GD 257 章）: 着いた印だけに飛べる、飛べない理由、確認、階と保存。
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";
import { distance } from "../src/core/body.js";
import { mapSpots, mapWarpBlocked } from "../src/core/map-warp.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { isSavedGame, migrateSavedGame } from "../src/core/save.js";
import { TILE } from "../src/data/dungeon.js";
import { MAP_WARP, MAP_WARP_TEXT as T } from "../src/data/map-warp.js";
import { createMapWarp } from "../src/input/map-warp.js";
import { closesOutside } from "../src/input/outside.js";
import { createInputRouter } from "../src/input/router.js";
import { createMapWarpDialog, pressedSpot } from "../src/ui/map-warp.js";
import { mapMarks } from "../src/ui/map-marks.js";
import { createMapViews } from "../src/ui/map-view.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const STAIRS = { x: 18, y: 2 }, LAMP = { x: 2, y: 2 }, BOX = { x: 18, y: 8 };
/** @param {{ x: number, y: number }} p */
const go = ({ x, y }) => /** @type {const} */ ({ type: "mapWarp", x, y });

/** 左の部屋に主人公と仲間、右に階段と宝箱。3 つとも一度着いている @param {Partial<GameState>} [more] @returns {GameState} */
function floor(more = {}) {
  const s = fromAscii([
    "#######################", "#.....###########.....#", "#.................>...#", "#..@..###########.....#", "#..MU.###########.....#", "#######################",
    "#######################", "#######################", "################......#", "#######################",
  ], { rooms: [{ x: 1, y: 1, w: 5, h: 4 }, { x: 17, y: 1, w: 5, h: 4 }] });
  return { ...s, seen: s.seen.map(() => 1), waypoints: [{ ...LAMP, lit: false }], chests: [{ ...BOX }], reached: [STAIRS, LAMP, BOX], ...more };
}
const foe = (/** @type {{ x: number, y: number }} */ p) => ({ ...fromAscii(["m"]).monsters[0], ...p });

test("着いた印へ飛ぶと、隣の空いたマスに着いて 1 ターンだけ進む。仲間も重ならずに近くへ並ぶ", () => {
  for (let rngState = 1; rngState <= 30; rngState++) {
    const s = floor({ rngState, items: [{ kind: "herb", x: 17, y: 1 }] }), copy = JSON.stringify(s);
    const t = reduce(s, go(STAIRS));
    assert.equal(JSON.stringify(s), copy);
    assert.equal(t.turn, s.turn + 1);
    assert.equal(distance(t.player, STAIRS), 1);
    assert.notDeepEqual([t.player.x, t.player.y], [17, 1], "アイテムの上には降りない");
    assert.equal(t.stairsPrompt, false, "階段は使わない");
    const cells = [t.player, ...t.allies].map((u) => `${u.x},${u.y}`);
    assert.equal(new Set(cells).size, 3);
    assert.equal(t.allies.length, 2);
    assert.ok(t.allies.every((a) => distance(a, t.player) <= 3));
  }
  const box = reduce(floor(), go(BOX));
  assert.deepEqual([distance(box.player, BOX), box.chests?.length], [1, 1], "宝箱は開けない");
});

test("着いていない・敵が見えている・大ボス戦・足止め・空きなし・もうそばにいるときは、場所もターンも変わらず理由が出る", () => {
  const s = floor();
  const bound = { ...s.player, ail: { ...s.player.ail, bind: 2 } };
  const walls = s.map.tiles.map((t, i) => (distance({ x: i % s.map.width, y: Math.floor(i / s.map.width) }, STAIRS) === 1 ? TILE.wall : t));
  for (const [state, why] of /** @type {[GameState, string][]} */ ([
    [floor({ reached: [LAMP] }), T.unreached], [floor({ reached: undefined }), T.unreached],
    [floor({ monsters: [foe({ x: 5, y: 1 })] }), T.foe],
    [floor({ bossMet: true, monsters: [{ ...foe({ x: 20, y: 8 }), species: "ooguro" }] }), T.boss],
    [floor({ player: bound }), T.bound], [floor({ map: { ...s.map, tiles: walls } }), T.full],
    [floor({ player: { ...s.player, x: 19, y: 3 } }), T.near],
  ])) {
    assert.equal(mapWarpBlocked(state, STAIRS), why);
    const t = reduce(state, go(STAIRS));
    assert.deepEqual([t.turn, t.player.x, t.player.y, t.rngState, t.log.at(-1)], [state.turn, state.player.x, state.player.y, state.rngState, why]);
    assert.ok(!mapMarks(state, true).some((m) => m.sign === "warp" && m.x === STAIRS.x + 0.5 && m.y === STAIRS.y + 0.5), `輪を付けない: ${why}`);
  }
  assert.equal(reduce(s, go({ x: 20, y: 3 })), s, "印のない所");
  const unseen = { ...s, seen: s.seen.map(() => 0) };
  assert.deepEqual(mapSpots(unseen).map((p) => p.kind), ["waypoint"], "見ていない階段と宝箱は、あることも知らせない");
  assert.equal(reduce(unseen, go(STAIRS)), unseen);
});

test("見えていない敵がいても、理由にも輪にも出ない。降りるマスは決まった順でなく、敵とは重ならない", () => {
  const hidden = foe({ x: 17, y: 1 });
  const spots = new Set();
  for (let rngState = 1; rngState <= 60; rngState++) {
    const s = floor({ rngState, monsters: [hidden] });
    assert.equal(mapWarpBlocked(s, STAIRS), null);
    assert.deepEqual(mapMarks(s, true).filter((m) => m.sign === "warp"), mapMarks(floor(), true).filter((m) => m.sign === "warp"));
    const { player } = reduce(s, go(STAIRS));
    assert.ok(player.x !== hidden.x || player.y !== hidden.y);
    spots.add(`${player.x},${player.y}`);
  }
  assert.ok(spots.size >= 5, `${[...spots]}`);
});

test("そのマスか隣に立つと着いたことになり、次の階へ行くと消える", () => {
  let s = floor({ reached: undefined, player: { ...floor().player, x: 5, y: 2 }, allies: [] });
  s = reduce(s, { type: "move", dir: "w" });
  assert.equal(s.reached, undefined, "2 マス先");
  s = reduce(s, { type: "move", dir: "w" });
  assert.deepEqual(s.reached, [LAMP], "隣");
  assert.equal(s.waypoints?.[0].lit, false);
  const game = createGame(5), stairs = game.map.tiles.indexOf(TILE.stairs), { width } = game.map;
  const at = { x: stairs % width, y: Math.floor(stairs / width) };
  const next = reduce({ ...game, levelChoice: null, monsters: [], reached: [at, { x: 1, y: 1 }], player: { ...game.player, ...at } }, { type: "descend" });
  assert.equal(next.floor, 2);
  const fresh = mapSpots(next).filter((p) => distance(p, next.player) <= 1).length;
  assert.equal(next.reached?.length ?? 0, fresh, "前の階の場所は残らない");
});

test("保存して再開しても行き先が残る。前の形式は、灯した道しるべだけ着いた所になる", () => {
  const s = { ...createGame(3), levelChoice: null, monsters: [] };
  const [a, b] = s.waypoints ?? [];
  const kept = JSON.parse(JSON.stringify({ ...s, reached: [{ x: b.x, y: b.y }] }));
  assert.ok(isSavedGame(kept));
  assert.equal(mapWarpBlocked(kept, b), null);
  assert.equal(isSavedGame({ ...kept, reached: [{ x: "1" }] }), false);
  const { reached: _, ...old } = s;
  const lit = { ...old, waypoints: [{ ...a, lit: true }, b] };
  const moved = /** @type {any} */ (migrateSavedGame(JSON.parse(JSON.stringify({ ...old, checkpoint: lit })), 20));
  assert.ok(isSavedGame(moved));
  assert.deepEqual([moved.reached, moved.checkpoint.reached], [undefined, [{ x: a.x, y: a.y }]]);
  assert.equal(mapWarpBlocked(moved, a), T.unreached);
  assert.equal(reduce(moved, { type: "wait" }).turn, moved.turn + 1);
});

/** 地図を開いた画面の入力 @param {GameState} first */
function play(first) {
  let state = first;
  /** @type {string[]} */
  const sounds = [];
  const view = /** @type {any} */ ({ started: true, naming: null, help: null, pause: null, soundOpen: false, dexOpen: false, mapOpen: true, mapAsk: null });
  const dialog = createMapWarpDialog({ onAnswer: (yes) => mapWarp.answer(yes), space: () => null });
  const redraw = () => dialog.update(state, view.mapOpen ? view.mapAsk : null);
  const ctx = /** @type {any} */ ({ state: () => state, view, redraw, select: (/** @type {string} */ k) => sounds.push(k), dispatch(/** @type {any} */ a) { state = reduce(state, a); redraw(); }, clicks: { stop: () => false }, expeditions: { isOpen: () => false } });
  const mapWarp = ctx.mapWarp = createMapWarp(ctx);
  return { view, sounds, mapWarp, state: () => state, input: createInputRouter(ctx), dialog: /** @type {any} */ (dialog.element) };
}

test("確認でやめると何も変わらず地図に戻り、決めると地図を閉じて飛ぶ。飛べない印は理由だけ", () => {
  const s = floor();
  for (const cancel of [(/** @type {ReturnType<typeof play>} */ g) => g.input({ type: "close" }), (/** @type {ReturnType<typeof play>} */ g) => g.dialog.querySelectorAll()[1].click()]) {
    const g = play(s);
    g.mapWarp.ask(STAIRS);
    assert.equal(g.dialog.style.display, "flex");
    assert.match(g.dialog.textContent, /階段: ここへワープ/);
    assert.ok(closesOutside(g.state(), g.view, { expeditions: false, registering: false, overlay: false }), "外を押してもやめられる");
    g.input({ type: "slot", index: 0 });
    g.input({ type: "move", dir: "e" });
    cancel(g);
    assert.deepEqual([g.state(), g.view.mapOpen, g.view.mapAsk, g.dialog.style.display], [s, true, null, "none"]);
  }
  for (const yes of [(/** @type {ReturnType<typeof play>} */ g) => g.input({ type: "confirm" }), (/** @type {ReturnType<typeof play>} */ g) => g.dialog.querySelectorAll()[0].click()]) {
    const g = play(s);
    g.mapWarp.ask(STAIRS);
    yes(g);
    assert.deepEqual([g.state().turn, distance(g.state().player, STAIRS), g.view.mapOpen, g.view.mapAsk], [s.turn + 1, 1, false, null]);
  }
  const far = floor({ reached: [] }), g = play(far);
  g.mapWarp.ask(STAIRS);
  assert.ok(g.dialog.textContent.includes(T.unreached));
  g.input({ type: "confirm" });
  assert.deepEqual([g.state(), g.view.mapOpen, g.view.mapAsk, g.sounds], [far, true, null, ["blocked", "cancel"]]);
});

test("印は指で押せる大きさで、地図が大きいときは輪の内側すべて。小さい地図に輪は出ない", () => {
  const s = floor(), cell = 4;
  const at = { x: (STAIRS.x + 0.5) * cell, y: (STAIRS.y + 0.5) * cell };
  assert.ok(MAP_WARP.touchPx >= 44);
  assert.equal(pressedSpot(floor({ chests: [] }), { x: at.x + 21, y: at.y }, cell, true)?.kind, "stairs");
  assert.equal(pressedSpot(floor({ chests: [] }), { x: at.x + 23, y: at.y }, cell, true), null);
  assert.equal(pressedSpot(floor({ chests: [] }), { x: at.x + 13, y: at.y }, cell, false), null);
  const big = { x: (STAIRS.x + 0.5) * 12, y: (STAIRS.y + 0.5) * 12 };
  assert.equal(pressedSpot(floor({ chests: [] }), { x: big.x - 25, y: big.y }, 12, false)?.kind, "stairs", "輪の内側");
  assert.equal(pressedSpot(floor({ chests: [] }), { x: big.x - 26, y: big.y }, 12, false), null);
  assert.equal(pressedSpot(s, { x: (BOX.x + 0.5) * cell, y: (BOX.y + 0.5) * cell }, cell, true)?.kind, "chest", "近いほう");
  assert.equal(mapMarks(s, true).filter((m) => m.sign === "warp").length, 2, "階段と宝箱。道しるべは隣にいる");
  assert.ok(!mapMarks(s, false).some((m) => m.sign === "warp"));
});

test("道しるべのボタンと数字キーも、大ボス戦の間は敵が見えていなくても飛べず、理由が出る。始まる前と倒したあとは飛べる", () => {
  const far = { ...STAIRS, lit: true }, boss = { ...foe({ x: 20, y: 8 }), species: "ooguro" };
  const press = {
    key: (/** @type {ReturnType<typeof play>} */ g) => g.input({ type: "slot", index: 0 }),
    button(/** @type {ReturnType<typeof play>} */ g) {
      const board = Object.assign(new El(), { clientWidth: 900, clientHeight: 600 });
      const maps = createMapViews(/** @type {any} */ (board), { onOpen() {}, onClose() {}, onWarp: g.mapWarp.warp });
      maps.update(g.state(), true);
      const button = /** @type {any} */ (maps.element).querySelectorAll().find((/** @type {El} */ el) => /道しるべ 1/.test(el.textContent));
      assert.equal(button.textContent.includes(T.boss), g.state().bossMet && g.state().monsters.length > 0, "ボタンの理由");
      button.click();
    },
  };
  for (const [name, run] of Object.entries(press)) {
    const fight = floor({ waypoints: [far], bossMet: true, monsters: [boss] }), g = play(fight);
    run(g);
    assert.deepEqual([g.state(), g.view.mapOpen], [fight, true], name);
    const t = reduce(fight, { type: "warp", index: 0 });
    assert.deepEqual([t.turn, t.player.x, t.player.y, t.log.at(-1)], [fight.turn, fight.player.x, fight.player.y, T.boss]);
    for (const more of [{ bossMet: false, monsters: [boss] }, { bossMet: true, monsters: [] }]) {
      const s = floor({ waypoints: [far], ...more }), ok = play(s);
      run(ok);
      assert.deepEqual([ok.state().turn, ok.state().player.x, ok.state().player.y, ok.view.mapOpen], [s.turn + 1, far.x, far.y, false], name);
    }
  }
});
