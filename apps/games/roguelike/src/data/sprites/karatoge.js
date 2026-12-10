// カラトゲの絵（16×16、待機 2 コマ）。棘の甲羅を背負う。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#ffffff", t: "#f0ecd0", g: "#7fb069", G: "#4f7a3d", b: "#d9b878", B: "#a8874a",
});

export const KARATOGE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, g: "#f2c14e", G: "#b88a22", t: "#ffffff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      ".......t...t....",
      "......ktk.ktk...",
      ".....kgggkgggk..",
      "....kgGgggGgggk.",
      "....kggGgggGggk.",
      ".kkkkgggGgggGgk.",
      "kbbbkGgggGgggGk.",
      "kbwkbkGGGGGGGGk.",
      "kbbbbkkkkkkkkkk.",
      "kbbbbbBBBBBBBBk.",
      ".kkkbBkkkkkBBk..",
      "...kbBk...kbBk..",
      "...kkkk...kkkk..",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      ".......t...t....",
      "......ktk.ktk...",
      ".....kgggkgggk..",
      "....kgGgggGgggk.",
      "....kggGgggGggk.",
      ".kkkkgggGgggGgk.",
      "kbbbkGgggGgggGk.",
      "kbkkbkGGGGGGGGk.",
      "kbbbbkkkkkkkkkk.",
      "kbbbbbBBBBBBBBk.",
      ".kkkbBkkkkkBBk..",
      "..kbBk....kbBk..",
      "..kkkk....kkkk..",
    ]),
  ]),
});
