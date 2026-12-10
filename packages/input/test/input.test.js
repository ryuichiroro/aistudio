import { test } from "node:test";
import assert from "node:assert/strict";
import { createKeyboard } from "@kit/input";

/**
 * KeyboardEvent の代わり（Node には無いため Event に必要な値を足す）。
 * @param {Record<string, unknown>} props
 */
function key(props) {
  const e = new Event("keydown", { cancelable: true });
  Object.assign(e, { code: "", key: "", repeat: false, ...props });
  return e;
}

test("割り当てたキーで抽象入力が届き、既定動作を止める", () => {
  const target = new EventTarget();
  const kb = createKeyboard({ KeyW: "up", "?": "help" }, { target });
  /** @type {string[]} */
  const got = [];
  kb.subscribe((input) => got.push(input));

  const e1 = key({ code: "KeyW", key: "w" });
  target.dispatchEvent(e1);
  target.dispatchEvent(key({ code: "Slash", key: "?" }));
  const e3 = key({ code: "KeyX", key: "x" });
  target.dispatchEvent(e3);

  assert.deepEqual(got, ["up", "help"]);
  assert.equal(e1.defaultPrevented, true);
  assert.equal(e3.defaultPrevented, false);
});

test("code を key より優先し、修飾キー併用は無視する", () => {
  const target = new EventTarget();
  const kb = createKeyboard({ Numpad8: "num", ArrowUp: "arrow" }, { target });
  /** @type {string[]} */
  const got = [];
  kb.subscribe((input) => got.push(input));
  target.dispatchEvent(key({ code: "Numpad8", key: "ArrowUp" }));
  target.dispatchEvent(key({ code: "ArrowUp", key: "ArrowUp", ctrlKey: true }));
  assert.deepEqual(got, ["num"]);
});

test("repeat: false で押しっぱなしを無視する", () => {
  const target = new EventTarget();
  const kb = createKeyboard({ Space: "wait" }, { target, repeat: false });
  let count = 0;
  kb.subscribe(() => count++);
  target.dispatchEvent(key({ code: "Space", key: " " }));
  target.dispatchEvent(key({ code: "Space", key: " ", repeat: true }));
  assert.equal(count, 1);
});

test("解除した購読者には届かず、dispose 後は誰にも届かない", () => {
  const target = new EventTarget();
  const kb = createKeyboard({ KeyA: { type: "move" } }, { target });
  let a = 0;
  let b = 0;
  const offA = kb.subscribe(() => a++);
  kb.subscribe(() => b++);
  target.dispatchEvent(key({ code: "KeyA" }));
  offA();
  target.dispatchEvent(key({ code: "KeyA" }));
  assert.deepEqual([a, b], [1, 2]);
  kb.dispose();
  const e = key({ code: "KeyA" });
  target.dispatchEvent(e);
  assert.deepEqual([a, b], [1, 2]);
  assert.equal(e.defaultPrevented, false);
});

test("割り当ての値はそのまま渡る（オブジェクトも可）", () => {
  const target = new EventTarget();
  const action = { type: "move", dir: "n" };
  const kb = createKeyboard({ ArrowUp: action }, { target });
  /** @type {unknown[]} */
  const got = [];
  kb.subscribe((input) => got.push(input));
  target.dispatchEvent(key({ code: "ArrowUp" }));
  assert.equal(got[0], action);
});
