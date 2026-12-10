// モコリの絵（16×16、待機 2 コマ）。丸い毛玉。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#ffffff", f: "#d9b38c", F: "#a8825e", l: "#f0d7b4", p: "#f08a9a",
});

export const MOKORI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#ff8fd8", F: "#c95aa8", l: "#ffc4ec", p: "#fff07a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      "....kkllllkk....",
      "...klllffffFk...",
      "..klffffffffFk..",
      "..kfwkffffwkFk..",
      "..kfkkffffkkFk..",
      ".kfpffffffffpFk.",
      ".kfffffkkfffFFk.",
      ".kfffffffffFFFk.",
      "..kFfffffffFFk..",
      "..kFFFFFFFFFFk..",
      "...kpkkkkkkpk...",
      "...kk......kk...",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkllllkk....",
      "...klllffffFk...",
      "..klffffffffFk..",
      "..kfwkffffwkFk..",
      "..kfkkffffkkFk..",
      ".kfpffffffffpFk.",
      ".kfffffkkfffFFk.",
      ".kfffffffffFFFk.",
      "..kFfffffffFFk..",
      "..kFFFFFFFFFFk..",
      "..kkpkkkkkkpkk..",
      "................",
    ]),
  ]),
});
