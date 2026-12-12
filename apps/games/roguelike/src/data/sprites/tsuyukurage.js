// ツユクラゲの絵（16×16、待機 2 コマ）。宙にただよう露のかたまり。

const palette = Object.freeze({
  ".": null, k: "#10202a", l: "#f0fff8", d: "#8fe0d0", D: "#4aa898", e: "#17343a",
});

export const TSUYUKURAGE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, l: "#fff0fa", d: "#e8a0d0", D: "#a85a98" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      "....kkllddkk....",
      "...klldddddDk...",
      "..kldddddddDDk..",
      "..kldeeddeedDk..",
      "..kddeeddeedDk..",
      "..kDDddddddDDk..",
      "...kkDkDDkDkk...",
      "....kdk.kdkk....",
      "....kdk.kdkdk...",
      "...kdk..kdkkdk..",
      "...kk...kk..kk..",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      "....kkllddkk....",
      "...klldddddDk...",
      "..kldddddddDDk..",
      "..kldeeddeedDk..",
      "..kddeeddeedDk..",
      "..kDDddddddDDk..",
      "...kkDkDDkDkk...",
      "...kkdkkdk.kk...",
      "..kdkdk.kdk.kdk.",
      "..kk.kdk.kdkkk..",
      "......kk..kk....",
      "................",
      "................",
    ]),
  ]),
});
