// コケヒヨの絵（16×16、待機 2 コマ）。苔玉のような丸い小鳥。頭に芽が生えている。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", g: "#6aa84a", G: "#3f7030", l: "#a8e070", y: "#f0b040", w: "#ffffff",
});

export const KOKEHIYO_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, g: "#e8a0c0", G: "#a05a80", l: "#ffe0f0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".......ll.......",
      "......lggl......",
      "....kkkkkkkk....",
      "...kgglgglggk...",
      "..kggggggggggk..",
      "..kgwkggggkwgk..",
      "..kgkkgyygkkgk..",
      "..kggggyyggggk..",
      ".kGggggggggggGk.",
      ".kGGggllllggGGk.",
      ".kGGgllllllgGGk.",
      "..kGGgllllgGGk..",
      "...kkkkkkkkkk...",
      ".....y....y.....",
      "....yy....yy....",
    ]),
    Object.freeze([
      "................",
      "................",
      ".......ll.......",
      "......lggl......",
      "....kkkkkkkk....",
      "...kgglgglggk...",
      "..kggggggggggk..",
      "..kgwkggggkwgk..",
      "..kgkkgyygkkgk..",
      "..kggggyyggggk..",
      ".kGGggllllggGGk.",
      ".kGGgllllllgGGk.",
      "..kGGgllllgGGk..",
      "...kkkkkkkkkk...",
      ".....y....y.....",
      "....yy....yy....",
    ]),
  ]),
});
