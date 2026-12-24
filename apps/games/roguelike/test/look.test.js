// 盤面を見渡す操作（GD 251 章）: 2 本指と右ドラッグでずれ、離すと元に戻り、ターンは進まない。見え方の実寸はブラウザで確かめる
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";
import { reduce } from "../src/core/reduce.js";
import { createClicks } from "../src/input/clicks.js";
import { createBoard } from "../src/ui/board.js";
import { bindBoard } from "../src/ui/board-input.js";
import { lookOffset } from "../src/ui/camera.js";
import { layoutPlan } from "../src/ui/layout.js";

const g = /** @type {any} */ (globalThis);
const saved = { ResizeObserver: g.ResizeObserver, window: g.window, devicePixelRatio: g.devicePixelRatio };
before(() => { installDom(); g.ResizeObserver = class { observe() {} }; g.devicePixelRatio = 3; });
after(() => { removeDom(); Object.assign(g, saved); });

const LEFT = 6, TOP = 47;
const W = 40, H = 30, HERO = { x: 20, y: 15 };

/** 390×844・画素比 3 の盤面。主人公は広い部屋の真ん中 @param {{ aiming?: boolean, blocked?: () => boolean }} [options] */
function setup({ aiming = false, blocked = () => false } = {}) {
  g.window = new El();
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? "#" : x === HERO.x && y === HERO.y ? "@" : ".")).join(""));
  let state = fromAscii(rows, { rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2 }] });
  state.seen = state.seen.map(() => 1);
  const board = createBoard(() => {});
  const element = /** @type {any} */ (board.element);
  const plan = layoutPlan(390, 844);
  Object.assign(element, { clientWidth: plan.board.width, clientHeight: plan.board.height });
  element.dataset.phone = String(plan.tabs);
  element.children[0].getBoundingClientRect = () => ({ left: LEFT, top: TOP });
  /** 上から順に届け、止められたら終わる @param {any} el @param {any} event */
  const deliver = (el, event) => { let on = true; event.stopImmediatePropagation = () => { on = false; }; for (const f of el.handlers[event.type] ?? []) if (on) f(event); };
  element.dispatchEvent = (/** @type {any} */ e) => deliver(element, { type: e.type });
  const out = { picked: /** @type {import("@kit/grid").Point[]} */ ([]), inputs: /** @type {string[]} */ ([]) };
  const menu = { isOpen: () => false, close() {}, open() {} };
  const clicks = createClicks({
    state: () => state, canAct: () => !blocked(), aiming: () => aiming, chooseItem() {}, face() {},
    dispatch: (a) => { state = reduce(state, a); draw(); }, input: (i) => { out.inputs.push(i.type === "move" ? `move:${i.dir}` : i.type); }, screen: /** @type {any} */ ({ menu, popup: menu }),
  });
  const draw = () => board.draw(state, 0, null, "s");
  const root = /** @type {any} */ ({ getBoundingClientRect: () => ({ left: 0, top: 0 }) });
  const press = bindBoard(root, board, { onInput: (i) => { out.inputs.push(i.type === "move" ? `move:${i.dir}` : i.type); }, onBoardClick: (cell, left, top, touch) => { out.picked.push(cell); clicks.board(cell, left, top, touch); }, canLook: clicks.look }, { ready: () => true, redraw: draw, onLook() {} });
  draw();
  /** @param {string} type @param {number} id @param {number} x @param {number} y @param {object} [more] */
  const fire = (type, id, x, y, more = {}) => {
    const event = { type, pointerId: id, clientX: x, clientY: y, pointerType: "touch", isPrimary: id === 1, detail: 1, button: 0, buttons: 0, prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...more };
    deliver(g.window, event);
    deliver(element, event);
    return event.prevented;
  };
  const tap = (/** @type {number} */ x, /** @type {number} */ y) => { for (const type of ["pointerdown", "pointerup", "click"]) fire(type, 1, x, y); };
  /** 主人公のマスの左上 */
  const hero = () => { const r = board.cellRect(HERO); return { x: Math.round(r.left), y: Math.round(r.top) }; };
  return { board, press, clicks, out, fire, tap, hero, state: () => state };
}
const RIGHT = { pointerType: "mouse", isPrimary: true, button: 2, buttons: 2 };

test("390×844: 1 マスは 37〜43px で、四隅と中央のタップで正しいマスが選ばれる", () => {
  const { width, height } = layoutPlan(390, 844).board;
  for (const [x, y] of [[2, 2], [width - 2, 2], [2, height - 2], [width - 2, height - 2], [width / 2, height / 2]]) {
    const { board, tap, out, clicks } = setup(); // タップで歩き出すので、毎回初めから
    const size = board.cellRect(HERO).width;
    assert.ok(size >= 37 && size <= 43, `${size}px`);
    tap(LEFT + x, TOP + y);
    clicks.stop();
    // 主人公のマスの中心が、盤面の真ん中
    assert.deepEqual(out.picked, [{ x: HERO.x + Math.floor((x - width / 2) / size + 0.5), y: HERO.y + Math.floor((y - height / 2) / size + 0.5) }], `(${x}, ${y})`);
  }
});

test("2 本指: つかんだ向きにずれ、離すと戻る。移動も攻撃も起きず、そのあとのタップは働く", () => {
  const { fire, hero, state, out, tap } = setup();
  const start = hero(), first = state();
  fire("pointerdown", 1, 100, 200);
  fire("pointerdown", 2, 200, 200);
  fire("pointermove", 1, 160, 170);
  fire("pointermove", 2, 260, 170);
  assert.deepEqual(hero(), { x: start.x + 60, y: start.y - 30 });
  fire("pointerup", 1, 160, 170);
  assert.deepEqual(hero(), start);
  fire("pointermove", 2, 320, 170);
  fire("pointerup", 2, 320, 170);
  fire("click", 2, 320, 170);
  assert.deepEqual([out.inputs, out.picked, state() === first], [[], [], true]);
  tap(start.x + 60, start.y + 20);
  assert.deepEqual([out.picked, out.inputs], [[{ x: HERO.x + 1, y: HERO.y }], ["move:e"]]);
});

test("右ドラッグ: ずれて、離すと戻る。動かさない右クリックでは何も起きない", () => {
  const { fire, hero, state, out } = setup();
  const start = hero(), first = state();
  fire("pointerdown", 1, 100, 100, RIGHT);
  fire("pointermove", 1, 104, 100, RIGHT);
  assert.deepEqual(hero(), start, "6px までは始めない");
  fire("pointermove", 1, 60, 130, RIGHT);
  assert.deepEqual(hero(), { x: start.x - 40, y: start.y + 30 });
  fire("pointerup", 1, 60, 130, { ...RIGHT, buttons: 0 });
  assert.deepEqual(hero(), start);
  assert.equal(fire("contextmenu", 1, 60, 130, RIGHT), true);
  fire("pointerdown", 1, 100, 100, RIGHT);
  fire("pointerup", 1, 100, 100, { ...RIGHT, buttons: 0 });
  assert.equal(fire("contextmenu", 1, 100, 100, RIGHT), false);
  assert.deepEqual([out.inputs, out.picked, state() === first, hero()], [[], [], true, start]);
});

test("自動移動は止めてから見渡す。向きの選択中と窓が開いている間はずれず、途中で開けば戻る", () => {
  const walk = setup();
  walk.clicks.board({ x: HERO.x + 5, y: HERO.y }, 0, 0);
  assert.equal(walk.clicks.walking(), true);
  walk.fire("pointerdown", 1, 100, 200);
  walk.fire("pointerdown", 2, 200, 200);
  assert.equal(walk.clicks.walking(), false);
  let open = true;
  for (const options of [{ aiming: true }, { blocked: () => open }]) {
    const { fire, hero, out } = setup(options);
    const start = hero();
    fire("pointerdown", 1, 100, 100, RIGHT);
    fire("pointermove", 1, 160, 100, RIGHT);
    fire("pointerup", 1, 160, 100, { ...RIGHT, buttons: 0 });
    assert.deepEqual([hero(), out.inputs], [start, []]);
  }
  open = false;
  const { fire, hero, press } = setup({ blocked: () => open });
  const start = hero();
  fire("pointerdown", 1, 100, 100, RIGHT);
  fire("pointermove", 1, 160, 100, RIGHT);
  assert.notDeepEqual(hero(), start);
  open = true;
  press.check();
  assert.deepEqual(hero(), start);
});

test("見つけた範囲より先へずれない。L 字に見つけた角の、何もない所へも行かない", () => {
  const map = { width: 40, height: 40 }, cell = 10, view = { width: 90, height: 90 };
  const seen = Array(map.width * map.height).fill(0);
  for (let i = 5; i <= 30; i++) seen[30 * map.width + i] = seen[i * map.width + 5] = 1; // (5, 5)〜(5, 30)〜(30, 30)
  const base = { x: 5 * cell + 5 - 45, y: 30 * cell + 5 - 45 };
  const at = (/** @type {number} */ x, /** @type {number} */ y) => lookOffset({ seen, map }, base, { x, y }, cell, view);
  assert.deepEqual(at(-9999, 0), { x: 31 * cell - view.width, y: base.y }, "右端は、見つけた最後のマスまで");
  assert.deepEqual(at(0, 9999), { x: base.x, y: 5 * cell }, "上端");
  assert.deepEqual(at(9999, -9999), base, "左と下は、もう見えている");
  const corner = at(-9999, 9999);
  assert.ok(corner.x > base.x && corner.y < base.y);
  assert.ok(seen.some((v, i) => {
    const x = (i % map.width) * cell, y = Math.floor(i / map.width) * cell;
    return v === 1 && x + cell > corner.x && x < corner.x + view.width && y + cell > corner.y && y < corner.y + view.height;
  }), "右上の隅でも、見つけたマスが入る");
  assert.deepEqual(at(-20, 10), { x: base.x + 20, y: base.y - 10 });
});
