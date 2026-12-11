// ポタリの絵（16×16、待機 2 コマ）。小さな水のしずく。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", b: "#4aa8e0", B: "#2a6ea8", l: "#c8ecff",
});

export const POTARI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#f0a050", B: "#b86a28", l: "#ffe6c0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      ".......kk.......",
      "......kbbk......",
      ".....klbbbk.....",
      "....klbbbbbk....",
      "....kbkbbkbk....",
      "...kbbbbbbbBk...",
      "...kbbbbbbbBk...",
      "...kBbbbbbBBk...",
      "....kBBBBBBk....",
      ".....kkkkkk.....",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      ".......kk.......",
      "......kbbk......",
      ".....klbbbk.....",
      "....klbbbbbk....",
      "....kbkbbkbk....",
      "...kbbbbbbbBk...",
      "...kbbbbbbbBk...",
      "...kBbbbbbBBk...",
      "....kBBBBBBk....",
      ".....kkkkkk.....",
      "................",
    ]),
  ]),
});
