// ツノウサの絵（16×16、待機 2 コマ）。角の生えた跳ねる獣。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#e8e8e8", F: "#a3a8b8", h: "#ffd75e", H: "#c99a2e", r: "#e0304a", p: "#f59ab0",
});

export const TSUNOUSA_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#7fe0ff", F: "#3f9fc8", h: "#ffffff", H: "#b8c4d0" }),
  frames: Object.freeze([
    Object.freeze([
      ".......kk.......",
      "......khHk......",
      ".k....khHk....k.",
      "kpk...khHk...kpk",
      "kpfk.kffffk.kfpk",
      ".kffkffffffkffk.",
      "..kffffffffffk..",
      "..kfrkffffrkFk..",
      "..kfkkffffkkFk..",
      "..kffffppffffk..",
      "...kffffffffk...",
      "..kffffffffFFk..",
      ".kfffffffffFFFk.",
      ".kFffffffffFFFk.",
      "..kFFkkkkkkFFk..",
      "...kk......kk...",
    ]),
    Object.freeze([
      "................",
      ".......kk.......",
      "......khHk......",
      ".k....khHk....k.",
      "kpk...khHk...kpk",
      "kpfk.kffffk.kfpk",
      ".kffkffffffkffk.",
      "..kffffffffffk..",
      "..kfrkffffrkFk..",
      "..kfkkffffkkFk..",
      "..kffffppffffk..",
      "...kffffffffk...",
      "..kffffffffFFk..",
      ".kfffffffffFFFk.",
      "..kFFkkkkkkFFk..",
      "...kk......kk...",
    ]),
  ]),
});
