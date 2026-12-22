# @kit/styles

- `COLOR` … 色のトークン（CSS の色文字列）: `background` `surface` `border` `text` `white` `muted`（読む補足の文字） `disabled`（使用不可） `decor`（飾りの灰色） `accent` `danger` `success` `rare` `hot` `cold` `earth` `blood` `overlay` `void`
- `FONT` … `mono`（CSS の font-family）
- `RADIUS` … 角丸 px: `small` `large`

## 例
```js
import { COLOR, FONT, RADIUS } from "@kit/styles";
Object.assign(panel.style, { background: COLOR.surface, color: COLOR.text, fontFamily: FONT.mono, borderRadius: `${RADIUS.small}px` });
ctx.fillStyle = COLOR.void;
```

## メモ
- 色は直書きせずトークンを使う。アプリでは役割（「HP が危険」など）→ トークンの対応を data に置く
- ドット絵のパレットはトークンの対象外（絵の一部なので絵のデータが持つ）
- 値は JS の定数。canvas にもインライン style にもそのまま渡せる
