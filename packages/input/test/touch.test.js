import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { swipeDirection, createSwipe, createPad } from "@kit/input";

test("swipeDirection: 45° ずつの 8 方向、短ければ null", () => {
  assert.equal(swipeDirection(0, -40, 24), "n");
  assert.equal(swipeDirection(40, -40, 24), "ne");
  assert.equal(swipeDirection(40, 5, 24), "e");
  assert.equal(swipeDirection(30, 30, 24), "se");
  assert.equal(swipeDirection(-3, 50, 24), "s");
  assert.equal(swipeDirection(-30, 30, 24), "sw");
  assert.equal(swipeDirection(-50, 0, 24), "w");
  assert.equal(swipeDirection(-30, -31, 24), "nw");
  assert.equal(swipeDirection(10, 10, 24), null);
  assert.equal(swipeDirection(-40, 15, 24), "w", "22.5° 未満のずれは真横");
});

/**
 * PointerEvent の代わり。
 * @param {string} type
 * @param {number} x
 * @param {number} y
 * @param {number} [pointerId]
 */
function pointer(type, x, y, pointerId = 1) {
  return Object.assign(new Event(type, { cancelable: true }), { clientX: x, clientY: y, pointerId });
}

test("createSwipe: 押して離した移動量で方向を通知し、タップや別の指は無視。dispose で止まる", () => {
  const target = new EventTarget();
  const swipe = createSwipe(target, { threshold: 20 });
  /** @type {string[]} */
  const got = [];
  swipe.subscribe((d) => got.push(d));
  target.dispatchEvent(pointer("pointerdown", 100, 100));
  target.dispatchEvent(pointer("pointerup", 140, 100));
  target.dispatchEvent(pointer("pointerdown", 100, 100));
  target.dispatchEvent(pointer("pointerup", 105, 103));
  target.dispatchEvent(pointer("pointerdown", 100, 100, 1));
  target.dispatchEvent(pointer("pointerup", 100, 160, 2));
  target.dispatchEvent(pointer("pointerdown", 100, 100));
  target.dispatchEvent(new Event("pointercancel"));
  target.dispatchEvent(pointer("pointerup", 100, 160));
  assert.deepEqual(got, ["e"]);
  swipe.dispose();
  target.dispatchEvent(pointer("pointerdown", 0, 0));
  target.dispatchEvent(pointer("pointerup", 0, -50));
  assert.deepEqual(got, ["e"]);
});

/** DOM の代わり（createElement と、子・style・イベントだけ） */
class FakeElement extends EventTarget {
  constructor(/** @type {string} */ tag) {
    super();
    this.tag = tag;
    /** @type {Record<string, string>} */
    this.style = {};
    /** @type {FakeElement[]} */
    this.children = [];
    this.textContent = "";
    this.type = "";
  }
  /** @param {...FakeElement} els */
  append(...els) { this.children.push(...els); }
  remove() {}
}
const fakeDocument = /** @type {Document} */ (/** @type {unknown} */ ({ createElement: (/** @type {string} */ t) => new FakeElement(t) }));

test("createPad: 格子に並べ、押すと通知し、押しっぱなしで繰り返し、離すと止まる", () => {
  mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  try {
    const pad = createPad([[{ label: "↑", input: "up" }, null], [null, { label: "・", input: "wait" }]], { document: fakeDocument, repeatDelay: 300, repeatInterval: 100 });
    const el = /** @type {FakeElement} */ (/** @type {unknown} */ (pad.element));
    assert.equal(el.children.length, 4);
    assert.equal(pad.buttons.length, 2);
    assert.equal(pad.buttons[0].textContent, "↑");
    /** @type {string[]} */
    const got = [];
    pad.subscribe((i) => got.push(i));
    const down = new Event("pointerdown", { cancelable: true });
    pad.buttons[0].dispatchEvent(down);
    assert.equal(down.defaultPrevented, true);
    assert.deepEqual(got, ["up"]);
    mock.timers.tick(299);
    assert.deepEqual(got, ["up"]);
    mock.timers.tick(1);
    mock.timers.tick(100);
    mock.timers.tick(100);
    assert.deepEqual(got, ["up", "up", "up"]);
    pad.buttons[0].dispatchEvent(new Event("pointerup"));
    mock.timers.tick(1000);
    assert.equal(got.length, 3);
    pad.buttons[1].dispatchEvent(new Event("pointerdown"));
    pad.buttons[1].dispatchEvent(new Event("pointerleave"));
    mock.timers.tick(1000);
    assert.deepEqual(got.slice(3), ["wait"]);
  } finally {
    mock.timers.reset();
  }
});
