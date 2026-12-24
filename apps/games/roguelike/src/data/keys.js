// PC のキー割り当て（GD 3 章）。キーは KeyboardEvent.code。@kit/input に渡す。

/**
 * @typedef {{ type: "move", dir: import("@kit/grid").Dir }
 *   | { type: "wait" }
 *   | { type: "attack" }
 *   | { type: "turn" }
 *   | { type: "confirm" }
 *   | { type: "inventory" }
 *   | { type: "allies" }
 *   | { type: "status" }
 *   | { type: "map" }
 *   | { type: "sound" }
 *   | { type: "help" }
 *   | { type: "dex" }
 *   | { type: "foot" }
 *   | { type: "tactic", id: number | null }
 *   | { type: "order" }
 *   | { type: "orderPick", id: number }
 *   | { type: "allyOrder", ids: readonly number[] }
 *   | { type: "slot", index: number }
 *   | { type: "skill", slot: number }
 *   | { type: "close" }} KeyAction
 * attack は向いている方の隣を攻撃、turn は向きだけ変える選択に入る（GD 35.4）。skill は主人公の slot 番目のスキル（向きが要るものは向きの選択に入る）。confirm は main.js が「仲間に加える」「階段を降りる」「最初から（シード付き）」のどれかに変える。close は仲間の申し出では閉じない（GD 231 章）。inventory・allies・status（自分のステータス画面）・slot は画面の操作
 * order は仲間の順番を並べ始める・やめる、orderPick は並べる間にカードを押す、allyOrder は並べたい順の id で並びを決める（GD 248 章）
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
  // 攻撃（向いている方の隣へ）と、向きだけ変える（続けて移動キー。GD 35.4）
  KeyF: { type: "attack" },
  KeyX: { type: "turn" },
  // 階段を降りる / 冒険が終わったら最初から
  Enter: { type: "confirm" },
  NumpadEnter: { type: "confirm" },
  // 持ち物を開く・閉じる、持ち物の 1〜12 番目を使う（開いているときだけ）
  KeyI: { type: "inventory" },
  // 仲間一覧を開く・閉じる
  KeyP: { type: "allies" },
  // 自分のステータス画面を開く・閉じる
  KeyT: { type: "status" },
  // 全体マップを開く・閉じる
  KeyM: { type: "map" },
  // 設定を開く・閉じる
  KeyO: { type: "sound" },
  // 操作の説明を開く・閉じる
  KeyH: { type: "help" },
  Slash: { type: "help" },
  // 図鑑を開く・閉じる（GD 31 章）
  KeyB: { type: "dex" },
  // 足元の画面（拾う / 交換する / そのまま。GD 26.2）
  KeyG: { type: "foot" },
  // 仲間の作戦を全員まとめて切り替える（GD 26.6。1 体ずつは P のあと番号キー）
  KeyR: { type: "tactic", id: null },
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
  // 主人公のスキル 1〜6（GD 21.1。移動・持ち物の番号キーと重ならない右手のキー）
  KeyY: { type: "skill", slot: 0 },
  KeyU: { type: "skill", slot: 1 },
  KeyJ: { type: "skill", slot: 2 },
  KeyK: { type: "skill", slot: 3 },
  KeyL: { type: "skill", slot: 4 },
  KeyN: { type: "skill", slot: 5 },
  // 開いている画面を閉じる。何も開いていなければ冒険中のメニューを開く（GD 198 章）
  Escape: { type: "close" },
});

/** スキルのボタンに出すキーの名前（KEY_BINDINGS の skill と同じ並び） */
export const SKILL_KEY_LABELS = Object.freeze(["Y", "U", "J", "K", "L", "N"]);


/** スワイプとみなす最小の距離（px） */
export const SWIPE_THRESHOLD = 24;

/** 仮想 8 方向パッド（@kit/input の createPad に渡す。中央は足踏み）。label は表示 @type {readonly (readonly { label: string, input: KeyAction }[])[]} */
export const TOUCH_PAD = Object.freeze([
  [{ label: "↖", input: { type: "move", dir: "nw" } }, { label: "↑", input: { type: "move", dir: "n" } }, { label: "↗", input: { type: "move", dir: "ne" } }],
  [{ label: "←", input: { type: "move", dir: "w" } }, { label: "・", input: { type: "wait" } }, { label: "→", input: { type: "move", dir: "e" } }],
  [{ label: "↙", input: { type: "move", dir: "sw" } }, { label: "↓", input: { type: "move", dir: "s" } }, { label: "↘", input: { type: "move", dir: "se" } }],
]);

/** 常に出すボタン（GD 17.1・68）: 盤面を押してできること（攻撃・足踏み・向き・地図）は置かない。 印（data/ui-icons.js の名前）と短いラベル。押すとキーと同じ入力。footOnly はアイテムの上にいるときだけ出す（GD 26.2） @type {readonly { icon: keyof typeof import("./ui-icons.js").UI_ICONS, label: string, input: KeyAction, footOnly?: boolean }[]} */
export const TOOLBAR = Object.freeze([
  { icon: "status", label: "ステータス", input: { type: "status" } },
  { icon: "foot", label: "足元", input: { type: "foot" }, footOnly: true },
  { icon: "dex", label: "記録", input: { type: "dex" } },
  { icon: "sound", label: "設定", input: { type: "sound" } },
  { icon: "help", label: "遊び方", input: { type: "help" } },
]);
