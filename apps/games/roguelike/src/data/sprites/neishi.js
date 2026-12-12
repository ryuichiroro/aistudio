// ネイシの絵（16×16、待機 2 コマ）。根に抱かれて動く小石。

const palette = Object.freeze({
  ".": null, k: "#14120f", s: "#8d9299", S: "#646a73", e: "#fff2b0", r: "#7a5230",
});

export const NEISHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, s: "#c9a0b4", S: "#94687f", r: "#4f7a52" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkssSSkk....",
      "...ksssrsSSSk...",
      "...ksesrssesk...",
      "..krssssrsssrk..",
      "..krrsssrrssrk..",
      "...krrrrsrrrk...",
      "..krkkrrrrkkrk..",
      ".krk..krrk..krk.",
      ".kk....kk....kk.",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkssSSkk....",
      "...ksssrsSSSk...",
      "...ksesrssesk...",
      "..krssssrsssrk..",
      "..krrsssrrssrk..",
      "..kkrrrrsrrrkk..",
      ".krkkkrrrrkkkrk.",
      ".kkk...kk...kkk.",
      "................",
    ]),
  ]),
});
