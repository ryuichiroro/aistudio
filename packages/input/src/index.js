// キーボード入力を、使う側が決めた抽象入力に変換して通知する。キー割り当ては持たない。

/**
 * キー → 抽象入力の割り当て。キーは KeyboardEvent.code（例: "KeyW", "Numpad8", "ArrowUp", "Space"）
 * または KeyboardEvent.key（例: "?"）。code を先に探す。
 * @template T
 * @typedef {Readonly<Record<string, T>>} KeyBindings
 */

/**
 * @typedef {object} KeyboardOptions
 * @property {Pick<EventTarget, "addEventListener" | "removeEventListener">} [target] 既定は window
 * @property {boolean} [repeat=true] 押しっぱなしの連続入力も通知するか
 */

/**
 * @template T
 * @typedef {object} Keyboard
 * @property {(listener: (input: T) => void) => () => void} subscribe 購読する。戻り値を呼ぶと解除
 * @property {() => void} dispose キーボードの監視をやめ、全購読を解除する
 */

/**
 * キーボードを監視し、割り当てのあるキーが押されたら抽象入力を購読者へ渡す。
 * 割り当てのあるキーは既定動作（スクロールなど）を止める。Ctrl/Alt/Meta 併用は無視する。
 * @template T
 * @param {KeyBindings<T>} bindings
 * @param {KeyboardOptions} [options]
 * @returns {Keyboard<T>}
 * @example
 * const kb = createKeyboard({ ArrowUp: "up", KeyW: "up", Space: "wait" });
 * const off = kb.subscribe((input) => console.log(input));
 * off(); // 解除
 */
export function createKeyboard(bindings, options = {}) {
  const target = options.target ?? window;
  const repeat = options.repeat ?? true;
  /** @type {Set<(input: T) => void>} */
  const listeners = new Set();

  /** @param {Event} event */
  const onKeyDown = (event) => {
    const e = /** @type {KeyboardEvent} */ (event);
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.repeat && !repeat) return;
    const input = Object.hasOwn(bindings, e.code)
      ? bindings[e.code]
      : Object.hasOwn(bindings, e.key) ? bindings[e.key] : undefined;
    if (input === undefined) return;
    e.preventDefault();
    for (const listener of [...listeners]) listener(input);
  };

  target.addEventListener("keydown", onKeyDown);

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispose() {
      target.removeEventListener("keydown", onKeyDown);
      listeners.clear();
    },
  };
}
export { swipeDirection, createSwipe, createPad } from "./touch.js";
export { pointToCell } from "./cell.js";
export { createPan } from "./pan.js";
