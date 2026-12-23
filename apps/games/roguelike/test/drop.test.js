// まとめて置く・近くに置く・拾い直さない印（GD 229 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { bagTotal } from "../src/core/bag.js";
import { canDrop } from "../src/core/drop.js";
import { isSavedGame } from "../src/core/save.js";
import { asksFoot, footOptions } from "../src/input/foot.js";
import { createClicks } from "../src/input/clicks.js";
import { KEY_BINDINGS } from "../src/data/keys.js";
import { DROP_REACH, INVENTORY_MAX, STACK_MAX } from "../src/data/rules.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
const HERB = "herb";
const BREAD = "bread";
/** 図の全体を 1 つの明るい部屋にして、薬草を n 個持たせる @param {string[]} rows @param {number} [n] @returns {GameState} */
const room = (rows, n = 1) => ({ ...fromAscii(rows, { rooms: [{ x: 1, y: 1, w: rows[0].length - 2, h: rows.length - 2 }] }), inventory: [HERB], counts: [n] });
/** @param {GameState} s @param {number} [count] */
const drop = (s, count) => reduce(s, { type: "drop", index: 0, ...(count === undefined ? {} : { count }) });
/** 床と持ち物の合計 @param {GameState} s @param {string} kind */
const total = (s, kind) => bagTotal(s, kind) + s.items.filter((i) => i.kind === kind).reduce((sum, i) => sum + (i.n ?? 1), 0);
/** @param {GameState} s @param {"e" | "w"} dir */
const walk = (s, dir) => reduce(s, { type: "move", dir, pickup: true });
const OPEN = ["######", "#....#", "#.@..#", "#....#", "######"];

test("まとめて置く: 3 個が 1 ターンで足元の山になり、枠が消える。個数を省けば 1 個", () => {
  const s = room(OPEN, 3);
  const all = drop(s, 3);
  assert.deepEqual([all.inventory, all.counts, all.turn], [[], [], 1]);
  assert.deepEqual(all.items, [{ kind: HERB, x: 2, y: 2, n: 3, own: true }]);
  assert.match(all.log.join("\n"), /3.*足元に置いた/);
  const one = drop(s);
  assert.deepEqual([one.counts, one.items], [[2], [{ kind: HERB, x: 2, y: 2, own: true }]]);
  for (const bad of [0, 4, 1.5, -1]) assert.equal(drop(s, bad), s, `${bad} 個は置けない`);
});

test("足元に別のアイテムがあれば隣に置き、元のアイテムは残る。装備品も同じ", () => {
  for (const kind of [HERB, "club"]) {
    const s = { ...room(OPEN), inventory: [kind], items: [{ kind: BREAD, x: 2, y: 2 }] };
    const after = drop(s);
    assert.deepEqual(after.items[0], { kind: BREAD, x: 2, y: 2 });
    const [, near] = after.items;
    assert.deepEqual([near.kind, Math.max(Math.abs(near.x - 2), Math.abs(near.y - 2))], [kind, 1]);
    assert.match(after.log.join("\n"), /近くに置いた/);
    assert.doesNotMatch(after.log.join("\n"), /足元に置いた/);
    assert.equal(after.rngState, drop({ ...s, items: [] }).rngState, "置く場所に乱数を使わない");
  }
});

test("入りきらない分は近くへ分ける: 足元の 3 個に 5 個置くと、足元 5 個と近く 3 個", () => {
  const s = { ...room(OPEN, 5), items: [{ kind: HERB, x: 2, y: 2, n: 3 }] };
  const after = drop(s, 5);
  assert.deepEqual(after.items.map((i) => [i.n, i.own]), [[STACK_MAX, true], [3, true]]);
  assert.equal(total(after, HERB), total(s, HERB));
  const partly = { ...s, items: [...s.items, { kind: HERB, x: 2, y: 1, n: 4 }] };
  const split = drop(partly, 5);
  assert.deepEqual(split.items.map((i) => i.n), [5, 5, 2], "近くの同じ山に足してから、次のマスへ");
  assert.equal(total(split, HERB), total(partly, HERB));
});

test("壁の向こう・角を挟む斜め・階段・置物・駒のいるマスには置かない。置けなければ state は変わらない", () => {
  const busy = (/** @type {string[]} */ rows, /** @type {Partial<GameState>} */ more = {}) => {
    const s = room(rows);
    return { ...s, items: [{ kind: BREAD, x: s.player.x, y: s.player.y }], ...more };
  };
  const at = { x: 2, y: 1 };
  /** @type {[string, GameState][]} */
  const none = [
    ["壁の向こう", busy(["#####", "#@#.#", "#####"])],
    ["壁の角", busy(["####", "#@##", "##.#", "####"])],
    ["階段", busy(["####", "#@>#", "####"])],
    ["敵", busy(["####", "#@m#", "####"])],
    ["仲間", busy(["####", "#@M#", "####"])],
    ["墓", busy(["####", "#@.#", "####"], { graves: [{ ...at, id: 9, name: "墓" }] })],
    ["宝箱", busy(["####", "#@.#", "####"], { chests: [at] })],
    ["道しるべ", busy(["####", "#@.#", "####"], { waypoints: [{ ...at, lit: false }] })],
    ["授けの石", busy(["####", "#@.#", "####"], { shrines: [at] })],
    ["いっぱいの山", busy(["####", "#@.#", "####"], { items: [{ kind: BREAD, x: 1, y: 1 }, { kind: HERB, ...at, n: STACK_MAX }] })],
  ];
  for (const [why, s] of none) {
    assert.equal(canDrop(s, 0), false, why);
    assert.equal(drop(s), s, why);
  }
  const hidden = busy(["####", "#@m#", "####"]);
  hidden.monsters[0].disguised = true;
  assert.equal(drop(hidden), hidden, "姿を隠した敵");
  const passed = drop(busy(["#####", "#@m.#", "#####"]));
  assert.deepEqual(passed.items[1], { kind: HERB, x: 3, y: 1, own: true }, "敵の先の空いたマスへ");
  assert.equal(passed.log.filter((l) => l.includes("置")).length, 1, "敵がいることは知らせない");
});

test("歩いて DROP_REACH マスまで。全部を置けないなら 1 つも置かない。階段の上なら近くに置く", () => {
  const row = (/** @type {number} */ far) => {
    const s = room([`#${"#".repeat(8)}#`, "#@.......#", `#${"#".repeat(8)}#`], 5);
    s.items = Array.from({ length: far }, (_, x) => ({ kind: BREAD, x: x + 1, y: 1 }));
    return s;
  };
  assert.equal(drop(row(DROP_REACH)).items.at(-1)?.x, DROP_REACH + 1);
  assert.equal(canDrop(row(DROP_REACH + 1), 0), false);
  const tight = { ...room(["####", "#@.#", "####"], 5), items: [{ kind: BREAD, x: 1, y: 1 }, { kind: HERB, x: 2, y: 1, n: 2 }] };
  assert.ok(canDrop(tight, 0, 3) && !canDrop(tight, 0, 5));
  assert.equal(drop(tight, 5), tight);
  const stairs = room(["####", "#>@#", "####"], 2);
  stairs.player.x = 1;
  assert.deepEqual(drop(stairs, 2).items, [{ kind: HERB, x: 2, y: 1, n: 2, own: true }]);
});

test("自動で拾う: 自分で置いた物と、ずらした物は、通っても拾わない。印のない物は拾う", () => {
  const base = { ...room(["#######", "#.@...#", "#######"], 2), items: [{ kind: BREAD, x: 2, y: 1 }] };
  let s = drop(base, 2);
  assert.deepEqual(s.items[1], { kind: HERB, x: 3, y: 1, n: 2, own: true });
  s = walk(s, "e");
  assert.deepEqual([s.inventory, s.items.length], [[], 2]);
  assert.match(s.log.at(-1) ?? "", /足元に.*がある/);
  assert.equal(asksFoot(base, s, { type: "move", dir: "e" }, "auto"), false);
  assert.equal(asksFoot(base, s, { type: "move", dir: "e" }, "ask"), true, "「確認する」は今までどおり聞く");
  const picked = reduce(s, { type: "pickup" });
  assert.deepEqual([picked.inventory, picked.counts, picked.items], [[HERB], [2], [{ kind: BREAD, x: 2, y: 1 }]]);
  assert.deepEqual(walk(picked, "w").inventory, [HERB, BREAD], "印のないものは拾う");
  let under = drop(room(["#######", "#.@...#", "#######"], 3), 3);
  under = walk(walk(under, "e"), "w");
  assert.deepEqual([under.inventory, under.items.length], [[], 1], "置いたマスに戻っても拾わない");
  assert.equal(footOptions(under, { step: "menu", cursor: 0 })[0].disabled, false);
});

test("自動で拾う: 持ち物がいっぱいでも、印のあるものでは確認を出さない。交換で手放した物にも印が付く", () => {
  const s = { ...room(["######", "#@...#", "######"]), inventory: new Array(INVENTORY_MAX).fill("club"), counts: undefined, items: [{ kind: BREAD, x: 1, y: 1 }] };
  const swapped = reduce(s, { type: "swap", give: { index: 0 } });
  assert.deepEqual(swapped.items, [{ kind: "club", x: 1, y: 1, own: true }]);
  const away = walk(swapped, "e");
  const back = walk(away, "w");
  assert.equal(back.items.length, 1);
  assert.equal(asksFoot(away, back, { type: "move", dir: "w" }, "auto"), false);
});

test("先頭の拾い手は、印のないものだけ隣から拾う", () => {
  const s = room(["#######", "#.@...#", "#.M...#", "#######"]);
  s.allies[0].species = "omochabako";
  s.inventory = [];
  const lying = { kind: BREAD, x: 4, y: 2 };
  assert.deepEqual(walk({ ...s, items: [lying] }, "e").inventory, [BREAD]);
  assert.deepEqual(walk({ ...s, items: [{ ...lying, own: true }] }, "e").inventory, []);
});

test("印つきの state を保存して読める。印のない古い途中セーブも読める", () => {
  const s = drop(room(OPEN, 3), 3);
  const loaded = JSON.parse(JSON.stringify(s));
  assert.ok(isSavedGame(loaded));
  assert.equal(loaded.items[0].own, true);
  assert.ok(isSavedGame({ ...loaded, items: [{ kind: HERB, x: 1, y: 1 }] }));
  assert.ok(!isSavedGame({ ...loaded, items: [{ kind: HERB, x: 1, y: 1, own: "yes" }] }));
});

test("メニュー: 2 個以上は「1つ置く」と「まとめて置く」、1 個は「置く」。置けなければ選べない。自分のメニューに「向きを変える」はない", () => {
  let s = room(OPEN, 3);
  /** @type {unknown[]} */
  const sent = [];
  /** @type {import("../src/ui/popup.js").PopupItem[]} */
  let items = [];
  const clicks = createClicks({
    state: () => s, canAct: () => true, aiming: () => false, chooseItem: () => {}, face: () => {}, dispatch: (a) => { sent.push(a); }, input: () => {},
    screen: /** @type {any} */ ({ menu: { close() {} }, popup: { close() {}, open: (/** @type {string} */ _, /** @type {typeof items} */ list) => { items = list; } } }),
  });
  clicks.item(0, 0, 0);
  assert.deepEqual(items.map((i) => i.label), ["使う", "1つ置く", "まとめて置く（3個）"]);
  items[1].onClick();
  items[2].onClick();
  assert.deepEqual(sent, [{ type: "drop", index: 0, count: 1 }, { type: "drop", index: 0, count: 3 }]);
  s = { ...room(["####", "#@.#", "####"], 3), items: [{ kind: BREAD, x: 1, y: 1 }, { kind: HERB, x: 2, y: 1, n: 3 }] };
  clicks.item(0, 0, 0);
  assert.deepEqual(items.map((i) => i.disabled ?? false), [false, false, true]);
  s = room(OPEN);
  clicks.item(0, 0, 0);
  assert.deepEqual(items.map((i) => i.label), ["使う", "置く"]);
  clicks.board({ x: 2, y: 2 }, 0, 0);
  assert.deepEqual(items.map((i) => i.label), ["足踏み", "スキル", "足元", "ステータス"]);
  assert.deepEqual(KEY_BINDINGS.KeyX, { type: "turn" });
});
