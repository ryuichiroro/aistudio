// トゲミの絵（16×16、待機 2 コマ）。棘の実がなる株。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#c0405a", F: "#80283a", t: "#f0e0c0", g: "#5a9a4a", G: "#3a6a2e", e: "#ffffff",
});

export const TOGEMI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#4a80d0", F: "#2a4a90", g: "#9a8a3a", G: "#6a5a22" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".....t..t.......",
      "....tkkkkt......",
      "...kffffffk.....",
      "..tkfefFefkt....",
      "...kffffFFk.....",
      "..tkfFFFFFkt....",
      "....kkkkkk......",
      "......kgk.......",
      "..kkk.kgk.kkk...",
      ".kgggkkgkkgggk..",
      "..kGGgggggGGk...",
      "...kkGGGGGkk....",
      "....kkkkkkk.....",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      ".....t..t.......",
      "....tkkkkt......",
      "...kffffffk.....",
      "..tkfefFefkt....",
      "...kffffFFk.....",
      "..tkfFFFFFkt....",
      "....kkkkkk......",
      "......kgk.......",
      "..kkk.kgk.kkk...",
      ".kgggkkgkkgggk..",
      "..kGGgggggGGk...",
      "...kkGGGGGkk....",
      "....kkkkkkk.....",
      "................",
    ]),
  ]),
});
