import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { visibleEnemies, walkStep, walkStop } from "../src/core/walk.js";
import { createClicks, directionTo } from "../src/input/clicks.js";
import { createControlSettingsStore } from "../src/ui/control-settings.js";
import { CONTROL_SETTINGS } from "../src/data/view.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

/** 部屋 1 つの横長の図（全部見たことがある） @param {string} row */
function hall(row) {
  const s = fromAscii(["#".repeat(row.length), row, "#".repeat(row.length)], { rooms: [{ x: 1, y: 1, w: row.length - 2, h: 1 }] });
  s.seen = s.seen.map(() => 1);
  return s;
}
const walkTo = (/** @type {number} */ x) => ({ goal: { x, y: 1 }, target: null });

/** 止まるまで 1 歩ずつ進める @param {GameState} s @param {import("../src/core/walk.js").Walk} walk */
function walkAll(s, walk) {
  for (let i = 0; i < 50; i++) {
    const dir = walkStep(s, walk);
    if (!dir) return { state: s, stop: "nostep" };
    const next = reduce(s, { type: "move", dir });
    const stop = walkStop(s, next, walk);
    if (stop) return { state: next, stop };
    s = next;
  }
  throw new Error("止まらない");
}

test("自動移動: 着いたら止まる。見たことのないマスとモンスターのいるマスは通らない", () => {
  const r = walkAll(hall("#@......#"), walkTo(6));
  assert.equal(r.stop, "arrived");
  assert.deepEqual([r.state.player.x, r.state.player.y], [6, 1]);
  const unknown = hall("#@......#");
  unknown.seen = unknown.seen.map(() => 0);
  assert.equal(walkStep(unknown, walkTo(6)), null, "知らない場所へは歩かない");
  assert.equal(walkStep(hall("#@.m....#"), walkTo(6)), null, "一本道にモンスターがいれば進まない");
});

test("自動移動の止まる条件: 敵が見えた・アイテムに乗った・階段に着いた・ダメージを受けた", () => {
  const s = hall("#@......#");
  const moved = reduce(s, { type: "move", dir: "e" });
  assert.equal(walkStop(s, moved, walkTo(6)), null, "何もなければ続ける");

  const foe = hall("#@.....m#");
  const seenBefore = { ...foe, monsters: [] }; // 1 歩前には見えていなかった
  const stepped = { ...foe, player: { ...foe.player, x: 2 } };
  assert.equal(walkStop(seenBefore, stepped, walkTo(5)), "enemy", "敵が見えた");
  assert.equal(walkStop(foe, foe, walkTo(5)), "blocked");
  assert.equal(walkStop(foe, stepped, walkTo(5)), null, "前から見えていた敵では止まらない");
  assert.equal(walkStop(seenBefore, stepped, { goal: { x: 7, y: 1 }, target: foe.monsters[0].id }), null, "近づいている相手は除く");

  const item = hall("#@......#");
  item.items = [{ kind: "herb", x: 3, y: 1 }];
  assert.equal(walkAll(item, walkTo(6)).stop, "item", "アイテムに乗った（拾った）");
  item.inventory = new Array(INVENTORY_MAX).fill("herb");
  const full = walkAll(item, walkTo(6));
  assert.equal(full.stop, "item", "持ち物がいっぱいで拾えなくても乗ったら止まる");
  assert.equal(full.state.player.x, 3);

  const stairs = walkAll(hall("#@..>...#"), walkTo(6));
  assert.ok(stairs.stop === "stairs" || stairs.stop === "prompt", stairs.stop);
  assert.equal(stairs.state.player.x, 4, "階段に着いた");

  const hurt = { ...moved, player: { ...moved.player, hp: moved.player.hp - 1 } };
  assert.equal(walkStop(s, hurt, walkTo(6)), "damage", "ダメージを受けた");
});

test("クリック: 床で自動移動が始まり、歩いている途中にもう一度クリックすると止まる。隣のマスは 1 歩", () => {
  let state = hall("#@......#");
  /** @type {string[]} */
  const inputs = [];
  /** @type {{ x: number, y: number }[]} */
  const faced = [];
  const closed = () => {};
  const clicks = createClicks({
    state: () => state, canAct: () => true, aiming: () => false, chooseItem: () => {}, face: (cell) => { faced.push(cell); },
    dispatch: (a) => { state = reduce(state, a); },
    input: (i) => { inputs.push(i.type === "move" ? `move:${i.dir}` : i.type); },
    screen: /** @type {any} */ ({ menu: { close: closed, open: closed }, popup: { close: closed, open: closed } }),
  });
  clicks.board({ x: 6, y: 1 }, 0, 0);
  assert.equal(state.player.x, 2, "すぐに 1 歩目");
  assert.equal(clicks.walking(), true);
  clicks.board({ x: 3, y: 1 }, 0, 0);
  assert.equal(clicks.walking(), false, "もう一度のクリックで止まる");
  assert.equal(state.player.x, 2, "止めるクリックでは動かない");
  clicks.board({ x: 3, y: 1 }, 0, 0);
  assert.deepEqual(inputs, ["move:e"], "隣のマスは 1 歩（キーと同じ入力）");
  assert.equal(clicks.walking(), false);
  assert.deepEqual(faced, [{ x: 6, y: 1 }, { x: 3, y: 1 }], "クリックしたマスの方を向く（止めるだけのクリックでは向かない）");
  assert.equal(directionTo({ x: 2, y: 2 }, { x: 0, y: 5 }), "sw", "投げる向きはクリックしたマスの方向");
});

test("自分のメニューのスキル: 一覧から選ぶとスキルのボタンと同じ入力になり、クールタイム中は選べず、戻れる", () => {
  const s = hall("#@......#");
  s.player.skills = [{ id: "rockbreak", cd: 0 }, { id: "rockbreak", cd: 3 }];
  /** @type {unknown[]} */
  const inputs = [];
  /** @type {import("../src/ui/popup.js").PopupItem[]} */
  let items = [];
  const clicks = createClicks({
    state: () => s, canAct: () => true, aiming: () => false, chooseItem: () => {}, face: () => {}, dispatch: () => {}, input: (i) => { inputs.push(i); },
    screen: /** @type {any} */ ({ menu: { close() {} }, popup: { close() {}, open: (/** @type {string} */ _, /** @type {typeof items} */ list) => { items = list; } } }),
  });
  const pick = (/** @type {string} */ label) => items.find((i) => i.label === label)?.onClick();
  clicks.board({ x: 1, y: 1 }, 0, 0);
  const main = items.map((i) => i.label);
  pick("スキル");
  assert.deepEqual(items.map((i) => i.disabled ?? false), [false, true, false]);
  assert.match(items[1].label, /あと 3 ターン/);
  pick("戻る");
  assert.deepEqual(items.map((i) => i.label), main);
  pick("スキル");
  items[0].onClick();
  assert.deepEqual(inputs, [{ type: "skill", slot: 0 }]);
  s.player.skills = [];
  clicks.board({ x: 1, y: 1 }, 0, 0);
  assert.equal(items.find((i) => i.label === "スキル")?.disabled, true);
});

test("足元を拾う・置く: どちらもターンを使う。足元に物があるときは近くに置き、いっぱいなら拾えない", () => {
  const s = hall("#@......#");
  s.inventory = ["herb", "bread"];
  const dropped = reduce(s, { type: "drop", index: 1 });
  assert.deepEqual(dropped.inventory, ["herb"]);
  assert.deepEqual(dropped.items, [{ kind: "bread", x: 1, y: 1, own: true }]);
  assert.equal(dropped.turn, 1);
  assert.deepEqual(reduce(dropped, { type: "drop", index: 0 }).items, [...dropped.items, { kind: "herb", x: 2, y: 1, own: true }], "足元に物があれば近くに置く");
  const picked = reduce(dropped, { type: "pickup" });
  assert.deepEqual(picked.inventory, ["herb", "bread"]);
  assert.equal(picked.turn, 2);
  assert.equal(reduce(picked, { type: "pickup" }), picked, "足元に何もなければ拾えない");
  const full = { ...dropped, inventory: new Array(INVENTORY_MAX).fill("herb") };
  assert.equal(reduce(full, { type: "pickup" }), full, "いっぱいなら拾えない");
});

test("パッドの表示設定: 標準は出さない。保存して読み込める。壊れた値は既定値", () => {
  /** @type {Record<string, string>} */
  const data = {};
  const storage = { getItem: (/** @type {string} */ k) => data[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data[k] = v; } };
  const store = createControlSettingsStore(storage);
  assert.deepEqual(store.load(), { ...CONTROL_SETTINGS.defaults });
  assert.ok(store.save({ ...CONTROL_SETTINGS.defaults, showPad: true }));
  assert.deepEqual(createControlSettingsStore(storage).load(), { ...CONTROL_SETTINGS.defaults, showPad: true });
  for (const bad of ["{x", JSON.stringify({ v: CONTROL_SETTINGS.version, data: { showPad: "yes" } }), JSON.stringify({ v: 99, data: { showPad: true } })]) {
    data[CONTROL_SETTINGS.storeKey] = bad;
    assert.deepEqual(createControlSettingsStore(storage).load(), { ...CONTROL_SETTINGS.defaults });
  }
});

test("自動移動は、まっすぐ行けるなら山なりにふくらまない。見えていない敵は避けない（GD 125 章）", () => {
  const rows = ["############", ...Array.from({ length: 7 }, (_, i) => (i === 3 ? "#@.........#" : "#..........#")), "############"];
  let s = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: 10, h: 7 }] });
  s.seen = s.seen.map(() => 1);
  const walk = { goal: { x: 10, y: 4 }, target: null };
  for (let i = 0; i < 9; i++) {
    const dir = walkStep(s, walk);
    assert.equal(dir, "e");
    s = reduce(s, { type: "move", dir: "e" });
  }
  assert.deepEqual([s.player.x, s.player.y], [10, 4]);

  // 上の近道の曲がり角の先に敵。見えていなければ近道へ進む
  const H = "#".repeat(40);
  const maze = fromAscii([H, "#@" + "#".repeat(38), "#." + "#".repeat(38), "#" + ".".repeat(30) + "m" + ".".repeat(7) + "#", ...[1, 2].map(() => "#." + "#".repeat(36) + ".#"), "#" + ".".repeat(38) + "#", H], { rooms: [] });
  maze.seen = maze.seen.map(() => 1);
  const hidden = { ...maze, player: { ...maze.player, x: 1, y: 1 } };
  const goal = { goal: { x: 38, y: 3 }, target: null };
  assert.ok(!visibleEnemies(hidden).includes(hidden.monsters[0].id), "まだ見えない");
  const corner = { ...hidden, player: { ...hidden.player, y: 3 } };
  assert.ok(!visibleEnemies(corner).includes(hidden.monsters[0].id));
  assert.equal(walkStep(corner, goal), "e", "見えない敵がいても近道へ進む");
  assert.equal(walkStep({ ...hidden, player: { ...hidden.player, y: 4 } }, goal), "n", "見えない敵がいても近道へ戻る");
});
