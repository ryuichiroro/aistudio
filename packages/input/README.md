# @kit/input

- `createKeyboard(bindings: Record<string, T>, options?): Keyboard<T>` … キー → 抽象入力 T に変換して通知
  - bindings のキーは `KeyboardEvent.code`（"KeyW", "Numpad8", "ArrowUp", "Space"）か `KeyboardEvent.key`。code を先に探す
  - options: `target`（既定 window）、`repeat`（押しっぱなしも通知、既定 true）
- `keyboard.subscribe(listener: (input: T) => void): () => void` … 購読。戻り値で解除
- `keyboard.dispose(): void` … 監視をやめ、全購読を解除
- `swipeDirection(dx, dy, threshold): Dir | null` … 移動量から 8 方向（45° の扇形、y は下が正）。短ければ null
- `createSwipe(target, { threshold = 24 }?): { subscribe, dispose }` … target 上のスワイプ（pointerdown → pointerup）を Dir で通知。タップは無視
- `createPad(rows: ({ label, input: T } | null)[][], { repeatDelay = 350, repeatInterval = 140, document }?): { element, buttons, subscribe, dispose }` … ボタンの格子（仮想パッド）。押した瞬間に T を通知し、押しっぱなしで繰り返す
- `createPan(target, { onStart?, onMove(dx, dy), onEnd, allowed?, ignore?, threshold = 6, window? }): { active, check, dispose }` … 2 本指か右ドラッグで見渡す。始まると、target の途中のタップ・スワイプ・長押しを取り消し、全部離すまで届けない
- `pointToCell(clientX, clientY, rect, { offsetX, offsetY, cellSize, pixelRatio = 1 }): { x, y }` … 画面上の点（クリック・タップ）を、スクロール・拡大した格子のマスに変える。rect は要素の left・top、offset と cellSize は描画の単位
## 例
```js
import { createKeyboard } from "@kit/input";
const kb = createKeyboard({ ArrowUp: { type: "move", dir: "n" }, Space: { type: "wait" } });
const off = kb.subscribe((action) => dispatch(action));
```

## メモ
- キー割り当ては持たない。使う側（アプリの data）から渡す
- 割り当てのあるキーだけ preventDefault する。Ctrl/Alt/Meta との同時押しは無視（ブラウザのショートカットを妨げない）
- テンキーは NumLock の有無で key が変わるため code（"Numpad8" など）で割り当てるとよい
- 方向の型は @kit/grid の Dir。パッドの並び（8 方向・足踏みなど）は使う側が決める
- スワイプの target には CSS の `touch-action: none`、パッドのボタンは `touch-action: manipulation`（自動で付く）でスクロール・ダブルタップ拡大と取り合わない
