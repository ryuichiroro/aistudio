// カゼキリの絵（16×16、待機 2 コマ）。刃のような翼で風を切る鳥。

const palette = Object.freeze({
  ".": null, k: "#0e1218", b: "#3f6fb0", B: "#7fb0e8", w: "#e8eef6", y: "#ffb020", r: "#d6334a",
});

export const KAZEKIRI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#b0503f", B: "#e8a07f", y: "#7fe0b0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "k..............k",
      "kBk...........kB",
      ".kBk...kkk...kBk",
      "..kBbk.kbBk.kbBk",
      "...kBbkbbbbkbBk.",
      "....kbbbwkbbbk..",
      ".....kbbbbyyk...",
      ".....kbbbbbk....",
      "......kbwwbk....",
      "......kbwwk.....",
      ".......kbbk.....",
      "......krkrk.....",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "........kkk.....",
      ".......kbBk.....",
      "......kbbbbk....",
      "..kkkkbbbwkbkkk.",
      ".kBBBbbbbbyykBBk",
      "kBbbkkbbbbbkkbbB",
      "kk...kbbbbbk..kk",
      "......kbwwbk....",
      "......kbwwk.....",
      ".......kbbk.....",
      "......krkrk.....",
      "................",
      "................",
      "................",
    ]),
  ]),
});
