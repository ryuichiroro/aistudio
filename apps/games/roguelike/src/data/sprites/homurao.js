// ホムラオの絵（16×16、待機 2 コマ）。炎の尾を持つ、足の速い獣。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", r: "#e06030", R: "#7a2a20", w: "#ffe8d0", f: "#ff9a30", F: "#ffe070",
});

export const HOMURAO_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, r: "#5070d0", R: "#283878", f: "#50b0ff", F: "#d0f8ff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "...........ff...",
      "..k..k.....fFf..",
      ".krkkrk...fFFf..",
      ".krrrrk...fFFFf.",
      "krrrrrrk..fFFFf.",
      "krwkrrrk..kfFfk.",
      "krkkrrrkkkkrrk..",
      "kkrrrrrrrrrrrk..",
      ".kwwrrrrrrrrrk..",
      "..kkkrrrrrrrrk..",
      "....krrwwwrrrk..",
      "....krrkkkrrrk..",
      "....krk..kkrk...",
      "....kRk...kRk...",
      "....kkk...kkk...",
    ]),
    Object.freeze([
      "................",
      "..........f.....",
      "..k..k....ff....",
      ".krkkrk..fFFf...",
      ".krrrrk..fFFFf..",
      "krrrrrrk..fFFFf.",
      "krwkrrrk..kfFfk.",
      "krkkrrrkkkkrrk..",
      "kkrrrrrrrrrrrk..",
      ".kwwrrrrrrrrrk..",
      "..kkkrrrrrrrrk..",
      "....krrwwwrrrk..",
      "....krrkkkrrrk..",
      "....krk..krrk...",
      "...kRk...kRk....",
      "...kkk...kkk....",
    ]),
  ]),
});
