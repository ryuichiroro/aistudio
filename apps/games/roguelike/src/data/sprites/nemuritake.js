// ネムリタケの絵（16×16、待機 2 コマ）。目を閉じた茸。胞子が舞う。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", c: "#b4609a", C: "#7c3d68", d: "#f4dcea", s: "#efe3c6", S: "#c4ae86", z: "#e6d8ff",
});

export const NEMURITAKE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, c: "#5fa8d8", C: "#3a6e98", d: "#e8fbff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".z...........z..",
      ".....kkkkkk.....",
      "...kkcccdcckk...",
      "..kcdccccccdck..",
      ".kcccccdcccccCk.",
      ".kcdccccccccdCk.",
      ".kCCCCCCCCCCCCk.",
      "..kkkkkkkkkkkk..",
      "....kssssssSk...",
      "....kskssksSk...",
      "....ksssssSSk...",
      "....kssssssSk...",
      "...kSSSSSSSSSk..",
      "....kkkkkkkkk...",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      ".z...........z..",
      ".....kkkkkk.....",
      "...kkcccdcckk...",
      "..kcdccccccdck..",
      ".kcccccdcccccCk.",
      ".kcdccccccccdCk.",
      ".kCCCCCCCCCCCCk.",
      "..kkkkkkkkkkkk..",
      "....kssssssSk...",
      "....kskssksSk...",
      "....ksssssSSk...",
      "....kssssssSk...",
      "...kSSSSSSSSSk..",
      "....kkkkkkkkk...",
    ]),
  ]),
});
