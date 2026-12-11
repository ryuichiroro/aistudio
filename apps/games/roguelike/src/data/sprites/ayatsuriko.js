// アヤツリコの絵（16×16、待機 2 コマ）。糸で吊られた人形使い。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", d: "#8a3a6a", D: "#5a2244", f: "#f0d8c8", h: "#2a1a2a", s: "#e0e0ff", e: "#4affd0", m: "#c04a5a",
});

export const AYATSURIKO_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "..s....s....s...",
      "..s....s....s...",
      "..s..kkkkk..s...",
      "..s.khhhhhk.s...",
      "..skhfffffhks...",
      "...khfekefhk....",
      "...khfffffhk....",
      "....kkfmfkk.....",
      "...kddkkkddk....",
      "..kdddDdDdddk...",
      ".kfkdDdDdDdkfk..",
      "..k.kdDdDdDk.k..",
      "....kDDDDDDk....",
      "....kk.kk.kk....",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "..s....s....s...",
      "..s....s....s...",
      "..s..kkkkk..s...",
      "..s.khhhhhk.s...",
      "..skhfffffhks...",
      "...khfekefhk....",
      "...khfffffhk....",
      "....kkfmfkk.....",
      "...kddkkkddk....",
      "..kdddDdDdddk...",
      ".kfkdDdDdDdkfk..",
      "..k.kdDdDdDk.k..",
      "....kDDDDDDk....",
      "....kk.kk.kk....",
      "................",
    ]),
  ]),
});
