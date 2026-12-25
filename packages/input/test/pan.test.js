import { test } from "node:test";
import assert from "node:assert/strict";
import { createPan, createSwipe } from "@kit/input";

/** 要素と window の代わり。ブラウザと同じく、window の capture のあとに要素へ届ける @param {() => boolean} [allowed] @param {() => boolean} [ignore] */
function setup(allowed, ignore) {
  const target = new EventTarget(), win = new EventTarget();
  /** @type {(string | number[])[]} */
  const log = [];
  const pan = createPan(target, { window: win, allowed, ignore, onStart: () => log.push("start"), onMove: (x, y) => log.push([x, y]), onEnd: () => log.push("end") });
  createSwipe(target).subscribe((dir) => log.push(`swipe:${dir}`));
  for (const type of ["click", "pointerdown", "pointercancel"]) target.addEventListener(type, () => log.push(type));
  /** @param {string} type @param {number} id @param {number} x @param {number} y @param {object} [more] */
  const fire = (type, id, x, y, more = {}) => {
    const make = () => Object.assign(new Event(type, { cancelable: true }), { pointerId: id, clientX: x, clientY: y, pointerType: "touch", isPrimary: id === 1, detail: 1, button: 0, buttons: 0, ...more });
    const outer = make();
    win.dispatchEvent(outer);
    if (!("outside" in more)) target.dispatchEvent(make());
    return outer.defaultPrevented;
  };
  const take = () => log.splice(0);
  return { fire, take, pan };
}
const RIGHT = { pointerType: "mouse", isPrimary: true, button: 2, buttons: 2 };
const UP = { ...RIGHT, buttons: 0 };

test("2 本指: 真ん中の動きを通知し、1 本離すと終わる。全部離すまで何も届かず、次の操作はふつうに届く", () => {
  const { fire, take } = setup();
  fire("pointerdown", 1, 100, 100);
  fire("pointermove", 1, 110, 100);
  assert.deepEqual(take(), ["pointerdown"]);
  fire("pointerdown", 2, 200, 100);
  assert.deepEqual(take(), ["pointercancel", "start"], "1 本目の操作を取り消してから始める");
  fire("pointermove", 1, 150, 120);
  fire("pointermove", 2, 240, 120);
  assert.deepEqual(take(), [[20, 10], [40, 20]]);
  fire("pointerup", 1, 150, 120);
  assert.deepEqual(take(), ["end"]);
  fire("pointermove", 2, 300, 200);
  fire("pointerdown", 3, 10, 10, { isPrimary: false });
  fire("pointerup", 3, 90, 10);
  fire("pointerup", 2, 300, 200);
  fire("click", 2, 300, 200);
  assert.deepEqual(take(), [], "残った指では何も起きない");
  fire("pointerdown", 1, 0, 0);
  fire("pointerup", 1, 50, 0);
  fire("click", 1, 50, 0);
  assert.deepEqual(take(), ["pointerdown", "swipe:e", "click"]);
});

test("pointercancel でも終わる。離したことを受け取れなくても、次の最初の指でやり直せる", () => {
  const { fire, take } = setup();
  fire("pointerdown", 1, 0, 0);
  fire("pointerdown", 2, 10, 0);
  take();
  fire("pointercancel", 2, 10, 0);
  assert.deepEqual(take(), ["end"]);
  fire("pointerdown", 1, 0, 0);
  assert.deepEqual(take(), ["pointerdown"]);
});

test("右ドラッグ: 6px から始まり、外で離しても終わる。クリックもメニューも出さない", () => {
  const { fire, take } = setup();
  fire("pointerdown", 1, 100, 100, RIGHT);
  fire("pointermove", 1, 105, 100, RIGHT);
  assert.deepEqual(take(), ["pointerdown"]);
  fire("pointermove", 1, 106, 100, RIGHT);
  fire("pointermove", 1, 160, 90, { ...RIGHT, outside: true });
  assert.deepEqual(take(), ["pointercancel", "start", [6, 0], [60, -10]]);
  fire("pointerup", 1, 160, 90, { ...UP, outside: true });
  assert.deepEqual(take(), ["end"]);
  assert.equal(fire("contextmenu", 1, 160, 90, UP), true);
  assert.deepEqual(take(), []);
});

test("動かさない右クリックと左ドラッグは、今までどおり。離したことが動きで分かれば終わる", () => {
  const { fire, take } = setup();
  fire("pointerdown", 1, 0, 0, RIGHT);
  fire("pointerup", 1, 0, 0, UP);
  assert.equal(fire("contextmenu", 1, 0, 0, UP), false);
  fire("pointerdown", 1, 0, 0, { ...RIGHT, button: 0, buttons: 1 });
  fire("pointermove", 1, 40, 0, { ...RIGHT, button: 0, buttons: 1 });
  fire("pointerup", 1, 40, 0, { ...UP, button: 0 });
  assert.deepEqual(take(), ["pointerdown", "pointerdown", "swipe:e"]);
  fire("pointerdown", 1, 0, 0, RIGHT);
  fire("pointermove", 1, 9, 0, RIGHT);
  take();
  fire("pointermove", 1, 30, 0, UP);
  assert.deepEqual(take(), ["end"]);
});

test("allowed が false なら、ずらさずに操作だけを取り消す。途中で false になれば check で終わる", () => {
  let ok = false;
  const { fire, take, pan } = setup(() => ok);
  fire("pointerdown", 1, 0, 0);
  fire("pointerdown", 2, 10, 0);
  fire("pointermove", 1, 50, 0);
  fire("pointerup", 2, 10, 0);
  fire("pointerup", 1, 50, 0);
  assert.deepEqual(take(), ["pointerdown", "pointercancel"], "スワイプにもならない");
  ok = true;
  fire("pointerdown", 1, 0, 0);
  fire("pointerdown", 2, 10, 0);
  take();
  pan.check();
  assert.equal(pan.active(), true);
  ok = false;
  pan.check();
  assert.deepEqual([take(), pan.active()], [["end"], false]);
  pan.dispose();
});

test("ignore が true の押し方は見渡す操作にせず、2 本目の指もそのまま届く", () => {
  const { fire, take } = setup(undefined, () => true);
  fire("pointerdown", 1, 100, 100);
  fire("pointerdown", 2, 200, 100);
  fire("pointermove", 2, 240, 100);
  assert.deepEqual(take(), ["pointerdown", "pointerdown"]);
});
