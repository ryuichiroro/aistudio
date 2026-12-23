// レベルアップの札の消え方（GD 240 章）: 4 秒か 2 手、窓の間は止まる、押すとすべて消えて盤面には届かない。見た目と指の操作はブラウザで確かめる。
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALLY_GROWTH } from "../src/data/play-text.js";
import { reduce } from "../src/core/reduce.js";
import { createGrowthClock, guardPress } from "../src/ui/growth-clock.js";
import { createAllyGrowth } from "../src/ui/ally-growth.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

/** @param {number | "player"} id @returns {import("../src/ui/play-text.js").AllyLevelView} */
const view = (id, to = 2) => ({ id, name: String(id), from: 1, to, stats: [], learned: [] });
/** @param {ReturnType<typeof createGrowthClock>} clock */
const ids = (clock) => clock.views().map((v) => v.id);

test("札は 4 秒で消える。時間を渡さない間（窓が開いている間）は減らず、増えもしない", () => {
  assert.equal(ALLY_GROWTH.ms, 4000);
  const clock = createGrowthClock();
  clock.show(view(1));
  clock.step(3000);
  assert.deepEqual(ids(clock), [1]);
  clock.step(999);
  assert.deepEqual(ids(clock), [1]);
  assert.equal(clock.step(1), true);
  assert.deepEqual(ids(clock), []);
});

test("主人公が 2 手進めたら消える。ただし、出てから 1 秒は残す", () => {
  const clock = createGrowthClock();
  clock.show(view(1));
  clock.step(1000);
  clock.move();
  assert.deepEqual(ids(clock), [1], "1 手では消えない");
  clock.move();
  assert.deepEqual(ids(clock), []);
  clock.show(view(1));
  clock.move();
  clock.move();
  clock.step(999);
  assert.deepEqual(ids(clock), [1], "1 秒までは残す");
  clock.step(1);
  assert.deepEqual(ids(clock), []);
});

test("同じ仲間がまた上がったら新しい中身で 4 秒に戻し、ほかの仲間の時間は変えない", () => {
  const clock = createGrowthClock();
  clock.show(view(1));
  clock.show(view(2));
  clock.step(3000);
  clock.move();
  clock.show(view(1, 3));
  assert.equal(clock.views().find((v) => v.id === 1)?.to, 3);
  clock.step(1000);
  assert.deepEqual(ids(clock), [1]);
  clock.move();
  assert.deepEqual(ids(clock), [1], "手数も初めから");
  clock.step(3000);
  assert.deepEqual(ids(clock), []);
});

/** window か盤面の代わり。capture の順に、stopPropagation まで届ける */
class Stage {
  /** @type {Record<string, ((e: any) => void)[]>} */
  handlers = {};
  /** @param {string} type @param {any} run */
  addEventListener(type, run) { (this.handlers[type] ??= []).push(run); }
}
/** @param {Stage[]} path @param {string} type @param {string} target */
function fire(path, type, target) {
  let stopped = false;
  for (const stage of path) if (!stopped) for (const run of stage.handlers[type] ?? []) run({ target, stopPropagation: () => { stopped = true; } });
}

test("札を押すとすべて消え、ターンも主人公の位置も変わらない。札のない所は今までどおり動ける", () => {
  const [win, frame, floor] = [new Stage(), new Stage(), new Stage()];
  let state = fromAscii(["#####", "#@..#", "#####"], { rooms: [{ x: 1, y: 1, w: 3, h: 1 }] });
  floor.addEventListener("click", () => { state = reduce(state, { type: "move", dir: "e" }); });
  let swipes = 0;
  floor.addEventListener("pointerup", () => { swipes++; });
  const clock = createGrowthClock();
  clock.show(view(1));
  clock.show(view("player"));
  guardPress(/** @type {any} */ (win), /** @type {any} */ (frame), (t) => /** @type {any} */ (t) === "card" && ids(clock).length > 0, () => clock.clear());
  const path = [win, frame, floor];
  const before = JSON.stringify(state);
  fire(path, "pointerdown", "card");
  fire(path, "pointerup", "floor"); // なぞって、札の外で離しても同じ
  assert.deepEqual(ids(clock), []);
  fire(path, "click", "floor"); // 札が消えたあとの click は、下のマスに来る
  assert.equal(JSON.stringify(state), before);
  assert.equal(swipes, 0);
  for (const type of ["pointerdown", "pointerup", "click"]) fire(path, type, "floor");
  assert.equal(state.player.x, 2);
  assert.equal(state.turn, 1);
});

test("途中セーブの再開と、レベルに関係のない変化では札を出さない", () => {
  const g = /** @type {any} */ (globalThis);
  const saved = { window: g.window, Node: g.Node };
  installDom();
  Object.assign(g, { window: new Stage(), Node: El });
  try {
    const [root, board] = [new El(), new El()];
    const growth = createAllyGrowth(/** @type {any} */ (root), /** @type {any} */ (board));
    const element = /** @type {El} */ (/** @type {any} */ (growth.element));
    element.querySelector = () => null;
    const s = fromAscii(["#####", "#@M.#", "#####"]);
    const stats = { hp: 1, atk: 1, def: 1, spd: 1, luk: 1 };
    const up = /** @type {typeof s} */ ({ ...s, turn: 1, events: [{ kind: "levelUp", unit: s.allies[0].id, level: 2, before: stats, after: stats, learned: null }] });
    growth.update(up, false, false); // タイトル
    growth.update({ ...up }, false, true); // 続きから
    assert.equal(element.children.length, 0);
    growth.update(s, false, true);
    growth.update(up, false, true);
    assert.equal(element.children.length, 1);
    growth.update({ ...up }, false, false); // タイトルに戻ると消える
    assert.equal(element.children.length, 0);
  } finally {
    Object.assign(g, saved);
    removeDom();
  }
});
