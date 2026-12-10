// ツチクレの絵（16×16、待機 2 コマ）。土の塊から生まれた小さな人形。

const palette = Object.freeze({
  ".": null, k: "#1a120c", c: "#8a5a34", C: "#b07a48", d: "#5e3a20", e: "#ffd35a", g: "#4f7a3a",
});

export const TSUCHIKURE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, c: "#6a7a9a", C: "#9aaccc", d: "#414e68", g: "#c95aa8" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......g.g.......",
      ".....kkgkk......",
      "....kCCCCCk.....",
      "...kCCcccCCk....",
      "...kCekcekCk....",
      "...kCcccccCk....",
      "....kcdddck.....",
      "..kkkcccccckk...",
      ".kCCkccdccckCk..",
      ".kCdkcccccckdk..",
      "..kk.kccccck.k..",
      ".....kcdkdck....",
      ".....kcckcck....",
      "....kkdk.kdkk...",
      "....kkkk.kkkk...",
    ]),
    Object.freeze([
      "................",
      "................",
      "......g.g.......",
      ".....kkgkk......",
      "....kCCCCCk.....",
      "...kCCcccCCk....",
      "...kCekcekCk....",
      "...kCcccccCk....",
      "..kkkcdddckkk...",
      ".kCCkccccccCCk..",
      ".kCdkccdccckdk..",
      "..kk.kccccck.k..",
      ".....kcdkdck....",
      ".....kcckcck....",
      "....kkdk.kdkk...",
      "....kkkk.kkkk...",
    ]),
  ]),
});
