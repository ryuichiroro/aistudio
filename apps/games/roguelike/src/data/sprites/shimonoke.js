// シモノケの絵（16×16、待機 2 コマ）。霜をまとう大きな獣。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#dfe8f0", F: "#9aaab8", i: "#8fd8ff", w: "#ffffff",
});

export const SHIMONOKE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#f0d8a8", F: "#b89a6a", i: "#ff9a6a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "..kk........kk..",
      ".kfFk......kFfk.",
      ".kffkkkkkkkkffk.",
      ".kffffffffffffk.",
      "kfffwkffffwkfffk",
      "kffffffffffffffk",
      "kfiffffkkffffifk",
      "kFffffwffwffffFk",
      "kFFffffffffffFFk",
      ".kFFFFFFFFFFFFk.",
      ".kFk.kFFFFk.kFk.",
      ".kkk..kkkk..kkk.",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "..kk........kk..",
      ".kfFk......kFfk.",
      ".kffkkkkkkkkffk.",
      ".kffffffffffffk.",
      "kfffwkffffwkfffk",
      "kffffffffffffffk",
      "kfiffffkkffffifk",
      "kFffffwffwffffFk",
      "kFFffffffffffFFk",
      ".kFFFFFFFFFFFFk.",
      ".kFk.kFFFFk.kFk.",
      ".kkk..kkkk..kkk.",
      "................",
    ]),
  ]),
});
