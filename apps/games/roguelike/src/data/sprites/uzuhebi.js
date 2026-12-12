// ウズヘビの絵（16×16、待機 2 コマ）。水の中でとぐろを巻くヘビ。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", b: "#3a80c8", B: "#24508a", w: "#e0f0ff", f: "#80e0ff", r: "#ff6080",
});

export const UZUHEBI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#c05a9a", B: "#7a3060", f: "#ffc0e0", r: "#60ffd0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "....kkkk........",
      "...kbbbbk.......",
      "..kbbbbbbk......",
      "..kbwkbbbk..f...",
      "..kbkkbbbkfff...",
      ".rrkbbbbbbkf....",
      "r...kkkkbbbk....",
      ".......kbbbk....",
      "...kkkkbbbBkkk..",
      "..kbbbbbbBkbbbk.",
      ".kbBBBBBBkbbbBk.",
      ".kbbbbbbbbbbbBk.",
      ".kwwwwbbbbbBBk..",
      "..kkkkkkkkkkk...",
      "................",
    ]),
    Object.freeze([
      "................",
      "....kkkk........",
      "...kbbbbk.......",
      "..kbbbbbbk......",
      "..kbwkbbbkff....",
      "..kbkkbbbkf.....",
      "...kbbbbbbkff...",
      "....kkkkbbbk....",
      ".......kbbbk....",
      "...kkkkbbbBkkk..",
      "..kbbbbbbBkbbbk.",
      ".kbBBBBBBkbbbBk.",
      ".kwwbbbbbbbbbBk.",
      ".kbbwwwwbbbBBk..",
      "..kkkkkkkkkkk...",
      "................",
    ]),
  ]),
});
