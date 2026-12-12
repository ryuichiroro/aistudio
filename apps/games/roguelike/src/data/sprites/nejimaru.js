// ネジマルの絵（16×16、待機 2 コマ）。背中のぜんまいで動く、丸い小さな機械。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", a: "#d0a060", A: "#9a6a38", g: "#7affd0", y: "#ffe080", D: "#5a5a68",
});

export const NEJIMARU_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, a: "#90b0d8", A: "#506a98", g: "#ff9a5a", y: "#f0f0ff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".....kkkkkk.....",
      "....kykyykyk....",
      ".....kkkkkk.....",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kaaaaaaaak...",
      "..kaaaaaaaaaak..",
      "..kkkkkkkkkkkk..",
      "..kkkgkkkkgkkk..",
      "..kkkgkkkkgkkk..",
      "..kAkkkkkkkkAk..",
      "...kAAAAAAAAk...",
      "....kkkkkkkk....",
      "...kDk....kDk...",
      "...kkk....kkk...",
    ]),
    Object.freeze([
      "................",
      "......kkkk......",
      "......kyyk......",
      "......kkkk......",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kaaaaaaaak...",
      "..kaaaaaaaaaak..",
      "..kkkkkkkkkkkk..",
      "..kkkkkkkkkkkk..",
      "..kkkgkkkkgkkk..",
      "..kAkkkkkkkkAk..",
      "...kAAAAAAAAk...",
      "....kkkkkkkk....",
      "....kDk..kDk....",
      "....kkk..kkk....",
    ]),
  ]),
});
