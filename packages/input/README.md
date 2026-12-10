# @kit/input

- `createKeyboard(bindings: Record<string, T>, options?): Keyboard<T>` … キー → 抽象入力 T に変換して通知
  - bindings のキーは `KeyboardEvent.code`（"KeyW", "Numpad8", "ArrowUp", "Space"）か `KeyboardEvent.key`。code を先に探す
  - options: `target`（既定 window）、`repeat`（押しっぱなしも通知、既定 true）
- `keyboard.subscribe(listener: (input: T) => void): () => void` … 購読。戻り値で解除
- `keyboard.dispose(): void` … 監視をやめ、全購読を解除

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
- タッチ（スワイプ・仮想パッド）は P5 で追加予定
