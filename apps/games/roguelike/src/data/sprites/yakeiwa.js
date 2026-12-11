// ヤケイワの絵（16×16、待機 2 コマ）。溶岩の割れ目がのぞく岩。目を閉じて眠る。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", r: "#5a4a44", R: "#3a2e2a", o: "#ff7a2a",
});

export const YAKEIWA_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, r: "#6a6a7a", R: "#3e3e4e", o: "#6ad0ff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkrrrRkk....",
      "...krrRrrrrRk...",
      "..krrrrrRrrrRk..",
      "..krkkrrrkkrRk..",
      ".krrrrrrrrrrRRk.",
      ".kroorrrroorRRk.",
      ".kRrrorrrrorRRk.",
      "..kRRRRRRRRRRk..",
      "...kkkkkkkkkk...",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkrrrRkk....",
      "...krrRrrrrRk...",
      "..krrrrrRrrrRk..",
      "..krkkrrrkkrRk..",
      ".krrrrrrrrrrRRk.",
      ".kroorrrroorRRk.",
      ".kRrrorrrrorRRk.",
      "..kRRRRRRRRRRk..",
      "...kkkkkkkkkk...",
      "................",
    ]),
  ]),
});
