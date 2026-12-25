# @kit/tooltip

- `createTooltip({ longPressMs = 450, moveTolerance = 10, gap = 6, document, onHold?: () => void }?): Tooltip` … 浮かせる要素を 1 つ作り document.body に足す（ブラウザ専用）。`onHold` は、指の長押しで説明を出すたびに呼ぶ
  - `tooltip.attach(target, content: () => string, { beside?: HTMLElement, within?: HTMLElement, leftOf?: () => HTMLElement | null, press?: boolean, focus?: boolean, keepWords?: boolean }?)` … マウスを乗せると出し、離すと消す。指では長押しで出し、次にどこかを触ると消える。content は出すたびに呼ぶ（`\n` で改行）。`beside` を渡すと、その要素の横に出す（縦に並んだ一覧向け）。`within` を渡すと、その要素の幅の中に出す（横に並んだカード向け）。`leftOf` は出すたびに呼び、返した要素の左の外側に出す（右端の一覧向け。null か左に入らなければ上か下）。`press` なら、押したときとキーボードで選んだときにも出す（説明を見るだけの行向け）。`focus` なら、キーボードで選んだときにも出す（押すと別のことが起きるボタン向け）。`keepWords` なら、空白と幅のない空白（U+200B）だけで折り返す
  - 長押しで出したときは、指を離したときの click を target に届けない
  - `tooltip.attachArea(target, at: (clientX, clientY) => { text, rect } | null, { keepWords }?)` … target の中の場所ごとに中身を変える（盤面のマスなど）。マウスは動くたびに at を呼び、中身か基準 rect が変わったら出し直す（null で消す）。指では長押しした場所で呼ぶ
  - `tooltip.hide()` … 消す（target を描き直すときなどに呼ぶ） / `tooltip.dispose()` … 取り除く
- `placeTooltip(anchor: Rect, tip: { width, height }, viewport: { width, height }, gap = 6): { left, top }` … 位置決め。基準の上に中央揃え、入らなければ下。画面の外にはみ出さない
- `placeBeside(anchor, tip, viewport, gap = 6): { left, top }` … 位置決め。基準の右、入らなければ左、どちらも入らなければ placeTooltip と同じ
- `placeWithin(anchor, tip, viewport, host: Rect, gap = 6): { left, top }` … 位置決め。host の幅の中で、基準の上、下、右、左の順に入る所
- `placeLeftOf(anchor, tip, viewport, host: Rect, gap = 6): { left, top }` … 位置決め。host の左の外側、入らなければ placeTooltip と同じ

## 例
```js
import { createTooltip } from "@kit/tooltip";
const tooltip = createTooltip();
tooltip.attach(slotEl, () => `${item.name}\n${item.description}`);
```

## メモ
- 色・フォントは @kit/styles のトークン
- 中身は文字だけ（textContent）。HTML は入らない
- target には `user-select: none` と `-webkit-touch-callout: none` を付け、contextmenu を止める（長押しで選択やメニューが出ないように）
- 1 つの tooltip を複数の target で使い回す。target が描き直されて消えても、付けた監視は要素と一緒に消える
