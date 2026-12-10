// PC のキー割り当て（GD 3 章）。キーは KeyboardEvent.code。@kit/input に渡す。

/**
 * @typedef {{ type: "move", dir: import("@kit/grid").Dir }
 *   | { type: "wait" }
 *   | { type: "confirm" }
 *   | { type: "inventory" }
 *   | { type: "allies" }
 *   | { type: "slot", index: number }
 *   | { type: "close" }} KeyAction
 * confirm は main.js が「仲間に加える」「階段を降りる」「最初から（シード付き）」のどれかに変える。close は仲間の申し出があれば「断る」。inventory・allies・slot は画面の操作
 */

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
  // 階段を降りる / 冒険が終わったら最初から
  Enter: { type: "confirm" },
  NumpadEnter: { type: "confirm" },
  // 持ち物を開く・閉じる、持ち物の 1〜12 番目を使う（開いているときだけ）
  KeyI: { type: "inventory" },
  // 仲間一覧を開く・閉じる
  KeyP: { type: "allies" },
  Digit1: { type: "slot", index: 0 },
  Digit2: { type: "slot", index: 1 },
  Digit3: { type: "slot", index: 2 },
  Digit4: { type: "slot", index: 3 },
  Digit5: { type: "slot", index: 4 },
  Digit6: { type: "slot", index: 5 },
  Digit7: { type: "slot", index: 6 },
  Digit8: { type: "slot", index: 7 },
  Digit9: { type: "slot", index: 8 },
  Digit0: { type: "slot", index: 9 },
  Minus: { type: "slot", index: 10 },
  Equal: { type: "slot", index: 11 },
  // メニュー・持ち物を閉じる
  Escape: { type: "close" },
});

