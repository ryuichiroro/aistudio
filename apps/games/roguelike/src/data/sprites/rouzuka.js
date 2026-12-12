// ロウヅカの絵（16×16、待機 2 コマ）。溶けかけた大きなろうそくの霊。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#ff8a30", F: "#ffe080", w: "#f4e8d0", W: "#c8b090",
});

export const ROUZUKA_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#4a90ff", F: "#c0f0ff", w: "#b070a0", W: "#7a4070" }),
  frames: Object.freeze([
    Object.freeze([
      ".......ff.......",
      "......fFFf......",
      "......fFFf......",
      "......ffff......",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kwwwwwwwwk...",
      "...kwwwwwwwwk...",
      "...kwkwwwwkwk...",
      "...kwkwwwwkwk...",
      "..kkwwwwwwwwkk..",
      "..kwwwkkkkwwwk..",
      "..kwwwwkkwwwwk..",
      ".kkWwwwwwwwwWkk.",
      "kWWWwwwwwwwwWWWk",
      "kkkkkkkkkkkkkkkk",
    ]),
    Object.freeze([
      "......f.........",
      "......ff........",
      ".....fFFf.......",
      "......fFFf......",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kwwwwwwwwk...",
      "...kwwwwwwwwk...",
      "...kwwwwwwwwk...",
      "...kwkwwwwkwk...",
      "..kkwwwwwwwwkk..",
      "..kwwwkkkkwwwk..",
      "..kwwwkkkkwwwk..",
      ".kkWwwwwwwwwWkk.",
      "kWWWwwwwwwwwWWWk",
      "kkkkkkkkkkkkkkkk",
    ]),
  ]),
});
