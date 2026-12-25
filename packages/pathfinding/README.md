# @kit/pathfinding

- `findPath(start: Point, goal: Point, { canPass, straight?, maxNodes? }): Point[] | null` … 8 方向・1 歩コスト 1 の A* 最短経路
  - 戻り値は start を含まず goal を含む座標の列。start = goal なら `[]`、届かなければ `null`
  - `canPass(from: Point, to: Point): boolean` … 隣の to へ 1 歩進めるか（範囲外・壁・斜めの角抜け・他の駒など）
  - `straight`（既定 false）… 歩数が同じ道のうち、斜めの少ないものを選ぶ。人に見せる移動が山なりにふくらまない
  - `maxNodes`（既定 10000）… 調べるマスの上限。超えたら `null`
  - 同点の候補は決まった順で選ぶので、同じ入力からは常に同じ経路
- `distanceField(start: Point, { width, height, canPass, limit?, until? }): number[]` … start から各マスまでの最短の歩数（幅優先探索）。行優先の配列で、届かない・limit を超えるマスは -1
  - `until(p)` … true を返すマスに着いたら、同じ歩数のマスまでで打ち切る（いちばん近いものを探すとき）

## 例
```js
import { findPath } from "@kit/pathfinding";
const path = findPath(enemy, player, {
  canPass: (from, to) => (equals(to, player) || !occupied(to)) && canMoveBetween(from, to),
});
if (path) moveTo(path[0]);
```

## メモ
- `canPass` は同じ引数に同じ答えを返すこと（呼ぶ回数と順番は決まっていない）
- `findPath` が `canPass` に渡す座標は 1 つを書き換えて使い回す。取っておくなら写しを作る（返す道の座標は毎回新しい）
- マスの中身は知らない。goal に駒が居るなら、canPass で goal だけ通れるようにする
- ヒューリスティックはチェビシェフ距離（8 方向・均一コストで最短を保証）
