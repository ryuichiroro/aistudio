// PC のキー割り当て（GD 3 章）。キーは KeyboardEvent.code。@kit/input に渡す。

/** @typedef {{ type: "move", dir: import("@kit/grid").Dir } | { type: "wait" } | { type: "restart" }} KeyAction restart のシードは main.js が足す */

/** @type {Readonly<Record<string, KeyAction>>} */
export const KEY_BINDINGS = Object.freeze({
  // 矢印（斜めはなし）
  ArrowUp: { type: "move", dir: "n" },
  ArrowDown: { type: "move", dir: "s" },
  ArrowLeft: { type: "move", dir: "w" },
  ArrowRight: { type: "move", dir: "e" },
  // テンキー
  Numpad8: { type: "move", dir: "n" },
  Numpad9: { type: "move", dir: "ne" },
  Numpad6: { type: "move", dir: "e" },
  Numpad3: { type: "move", dir: "se" },
  Numpad2: { type: "move", dir: "s" },
  Numpad1: { type: "move", dir: "sw" },
  Numpad4: { type: "move", dir: "w" },
  Numpad7: { type: "move", dir: "nw" },
  Numpad5: { type: "wait" },
  // WASD + QEZC
  KeyW: { type: "move", dir: "n" },
  KeyE: { type: "move", dir: "ne" },
  KeyD: { type: "move", dir: "e" },
  KeyC: { type: "move", dir: "se" },
  KeyS: { type: "move", dir: "s" },
  KeyZ: { type: "move", dir: "sw" },
  KeyA: { type: "move", dir: "w" },
  KeyQ: { type: "move", dir: "nw" },
  // 足踏み
  Space: { type: "wait" },
  // ゲームオーバーから最初へ
  Enter: { type: "restart" },
  NumpadEnter: { type: "restart" },
});

