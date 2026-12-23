// attach の動き: 長押し・短く押す・キーボードで選ぶ。大きさのない、最小の要素で確かめる。
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createTooltip } from "@kit/tooltip";

/** 登録した順に呼ぶ、最小の要素 */
class Node {
  style = /** @type {any} */ ({ getPropertyValue: () => "" });
  textContent = "";
  clientWidth = 400;
  clientHeight = 600;
  /** @type {Record<string, ((e: any) => void)[]>} */
  on = {};
  setAttribute() {}
  append() {}
  matches() { return true; }
  getBoundingClientRect() { return { left: 10, top: 300, width: 100, height: 40 }; }
  /** @param {string} type @param {(e: any) => void} run */
  addEventListener(type, run) { (this.on[type] ??= []).push(run); }
  /** @param {string} type @param {object} [props] */
  fire(type, props) {
    let stopped = false;
    const event = { pointerType: "touch", clientX: 0, clientY: 0, preventDefault() {}, stopImmediatePropagation() { stopped = true; }, ...props };
    for (const run of this.on[type] ?? []) if (!stopped) run(event);
  }
}

/** @param {object} [options] */
function setup(options) {
  const doc = Object.assign(new Node(), { body: new Node(), documentElement: new Node(), createElement: () => new Node() });
  let holds = 0;
  const tooltip = createTooltip({ document: /** @type {any} */ (doc), onHold: () => { holds++; } });
  /** @type {string[]} */
  const clicked = [];
  const make = (/** @type {string} */ name) => {
    const el = new Node();
    tooltip.attach(/** @type {any} */ (el), () => name, options);
    el.addEventListener("click", () => clicked.push(name));
    return el;
  };
  const shown = () => (tooltip.element.style.display === "block" ? tooltip.element.textContent : null);
  const press = (/** @type {Node} */ el, /** @type {number} */ ms) => { doc.fire("pointerdown"); el.fire("pointerdown"); mock.timers.tick(ms); el.fire("pointerup"); el.fire("click"); };
  return { a: make("a"), b: make("b"), clicked, shown, press, holds: () => holds };
}

beforeEach(() => { mock.timers.reset(); mock.timers.enable({ apis: ["setTimeout"] }); });

test("長押しは説明を出すだけで、押したことにしない。短く押すと 1 回だけ届く", () => {
  const { a, clicked, shown, press, holds } = setup({ focus: true });
  press(a, 500);
  assert.equal(holds(), 1);
  assert.deepEqual([shown(), clicked], ["a", []]);
  press(a, 100);
  assert.deepEqual([shown(), clicked], [null, ["a"]]);
  assert.equal(holds(), 1, "短く押しただけでは知らせない");
});

test("focus: キーボードで選ぶと出て、移ると消える。押しても出さない。省くと、選んでも出さない", () => {
  const { a, shown } = setup({ focus: true });
  a.fire("focus");
  assert.equal(shown(), "a");
  a.fire("blur");
  assert.equal(shown(), null);
  a.fire("click");
  assert.equal(shown(), null);
  const plain = setup();
  plain.a.fire("focus");
  assert.equal(plain.shown(), null);
});

test("続けて別の要素を長押しして選択が移っても、あとの説明は消えない", () => {
  const { a, b, shown, press } = setup({ focus: true });
  press(a, 500);
  press(b, 500);
  a.fire("blur");
  assert.equal(shown(), "b");
});
