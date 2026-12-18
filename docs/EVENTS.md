# 戦闘イベント

`src/core/log.js` の `GameEvent` が型の定義。`reduce` はターンごとに `state.events` を作り、描画はイベント発生時の位置と結果を読む。

## 攻撃

```js
{
  kind: "attack",
  attacker: "player",
  target: 5,
  from: { x: 3, y: 2 },
  to: { x: 4, y: 2 },
  hit: true,
  damage: 24,
  critical: true,
}
```

- `attacker` と `target` は `"player"` または駒の数値 ID。`from` と `to` は攻撃の接点に対応するマス座標。
- `hit` は命中結果、`damage` は対象に対するダメージ。スキルによる攻撃には `skill` にスキル ID が付く。
- `critical: true` はその命中で会心が成立したことを示す。`false` や省略は通常扱い。複数の相手や連撃では各命中のイベントに個別に載る。
- 本編と G00 はこの形式を使う。表示文はゲームのログ、描画に必要な判定はイベントから読む。
