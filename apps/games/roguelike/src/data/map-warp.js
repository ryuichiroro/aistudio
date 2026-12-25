// 大きい地図の印へのワープ（GD 257 章）: 文と、印を押したとみなす大きさ。

/** 印の種類。地図に印の出る、動かない場所 @typedef {"stairs" | "waypoint" | "chest"} SpotKind */

export const MAP_WARP = Object.freeze({
  /** 印を押したとみなす大きさの最小（画面の px、直径）。指は太いので大きく。印の輪がこれより大きければ、輪の内側すべて */
  touchPx: 44, mousePx: 24,
});

export const MAP_WARP_TEXT = Object.freeze({
  /** @type {Readonly<Record<SpotKind, (number: number) => string>>} */
  names: Object.freeze({ stairs: () => "階段", waypoint: (n) => `道しるべ ${n}`, chest: () => "宝箱" }),
  ask: "ここへワープ",
  about: "仲間と一緒にすぐそばへ飛ぶ（1 ターン）",
  go: "ワープする{（Enter）}",
  cancel: "やめる{（Esc）}",
  back: "地図に戻る{（Esc）}",
  /** 飛んだときのログ @param {string} name */
  done: (name) => `${name}のそばへ飛んだ。`,
  /** 飛べない理由。見えていない敵のことは、ここにも書かない */
  unreached: "まだ着いていない（そばまで行くと飛べる）",
  near: "もうそばにいる",
  bound: "足止めされていて飛べない",
  foe: "敵が見えている間は飛べない",
  boss: "大ボスとの戦いが終わるまで飛べない",
  full: "そばに降りられる場所がない",
});
