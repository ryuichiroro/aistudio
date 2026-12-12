// ドロメの絵（16×16、待機 2 コマ）。一つ目の、泥のかたまり。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", m: "#8a6a4a", M: "#5a4230", l: "#b09070", w: "#ffffff", i: "#ffb020",
});

export const DOROME_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, m: "#6a8a5a", M: "#3a5a38", l: "#a0c890", i: "#ff5a7a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkmmmmkk....",
      "...kmmllllmmk...",
      "..kmmmmmmmmmmk..",
      "..kmmkkkkkkmmk..",
      ".kmmkwwwwwwkmmk.",
      ".kmmkwwiiwwkmmk.",
      ".kmmkwikkiwkmmk.",
      ".kmmmkwiiwkmmmk.",
      "kmMmmkkkkkkmmMmk",
      "kMMmMMmmmmMMmMMk",
      "kMMMMMMMMMMMMMMk",
      ".kkkkkkkkkkkkkk.",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkmmmmkk....",
      "...kmmllllmmk...",
      ".kkmmmmmmmmmmkk.",
      ".kmmkkkkkkkkmmk.",
      "kmmkwwwiiwwwkmmk",
      "kmmkwwikkiwwkmmk",
      "kmmmkkkkkkkkmmmk",
      "kmMmmmmmmmmmmMmk",
      "kMMmMMmmmmMMmMMk",
      "kMMMMMMMMMMMMMMk",
      ".kkkkkkkkkkkkkk.",
    ]),
  ]),
});
