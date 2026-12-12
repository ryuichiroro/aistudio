// シダガクレの絵（16×16、待機 2 コマ）。丸まったシダの葉。

const palette = Object.freeze({
  ".": null, k: "#0c140c", g: "#3f8a3c", G: "#8fcf5a", e: "#fff6d0",
});

export const SHIDAGAKURE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, g: "#a05a2c", G: "#e0a04a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      ".....kkkkk......",
      "...kkgggggkk....",
      "..kgGGGGGGggk...",
      "..kgGkkkkGGgk...",
      ".kgGkggggkGGgk..",
      ".kgGkgekgkkGgk..",
      ".kgGkggkGGkGgk..",
      ".kggGkkGGkGGgk..",
      "..kggGGGkGGgk...",
      "...kkgggggGgk...",
      "..kk.kkkkgGgkk..",
      ".kgGkk.kgGgkgGk.",
      "..kkGGkgGgkGGk..",
      "....kkkkkkkkk...",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      ".....kkkkk......",
      "...kkgggggkk....",
      "..kgGGGGGGggk...",
      "..kgGkkkkGGgk...",
      ".kgGkggggkGGgk..",
      ".kgGkgekgkkGgk..",
      ".kgGkggkGGkGgk..",
      ".kggGkkGGkGGgk..",
      "..kggGGGkGGgk...",
      ".kkkkgggggGgkkk.",
      "kgGGkkkkgGgkGGgk",
      ".kkkGGkgGgkGkkk.",
      "....kkkkkkkkk...",
    ]),
  ]),
});
