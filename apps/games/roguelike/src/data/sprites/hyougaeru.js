// ヒョウガエルの絵（16×16、待機 2 コマ）。氷をまとうカエル。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", g: "#7ac8d8", G: "#3e8a9a", i: "#e8fbff", w: "#ffffff",
});

export const HYOUGAERU_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, g: "#b8e07a", G: "#6a9a3a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "...kkk....kkk...",
      "..kwkgk..kgkwk..",
      "..kgggkkkkgggk..",
      ".kggggggggggggk.",
      ".kgiigggggggiGk.",
      ".kgggkkkkkkgGGk.",
      ".kGgggggggggGGk.",
      "..kGGGGGGGGGGk..",
      ".kgGk......kGgk.",
      ".kkkk......kkkk.",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      "...kkk....kkk...",
      "..kwkgk..kgkwk..",
      "..kgggkkkkgggk..",
      ".kggggggggggggk.",
      ".kgiigggggggiGk.",
      ".kgggkkkkkkgGGk.",
      ".kGgggggggggGGk.",
      "..kGGGGGGGGGGk..",
      ".kgGk......kGgk.",
      ".kkkk......kkkk.",
      "................",
    ]),
  ]),
});
