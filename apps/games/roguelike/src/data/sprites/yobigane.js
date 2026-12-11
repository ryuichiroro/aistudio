// ヨビガネの絵（16×16、待機 2 コマ）。目のある金の釣鐘。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#16100a", w: "#fffbe0", f: "#d8a836", F: "#8f6a1c", l: "#ffe48a", p: "#5a3a1a",
});

export const YOBIGANE_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      ".......kk.......",
      "......kFFk......",
      ".....kllFFk.....",
      "....kllffFFk....",
      "....kllffFFk....",
      "...kllffffFFk...",
      "...kllffffFFk...",
      "..kllfwffwfFFk..",
      "..kllfkffkfFFk..",
      ".kllffffffffFFk.",
      ".kllffppppffFFk.",
      "kllffffffffffFFk",
      "kllffffffffffFFk",
      "kFFFFFFFFFFFFFFk",
      ".kkkkkkppkkkkkk.",
      "......kpk.......",
    ]),
    Object.freeze([
      ".......kk.......",
      "......kFFk......",
      ".....kllFFk.....",
      "....kllffFFk....",
      "....kllffFFk....",
      "...kllffffFFk...",
      "...kllffffFFk...",
      "..kllfwffwfFFk..",
      "..kllfkffkfFFk..",
      ".kllffffffffFFk.",
      ".kllffppppffFFk.",
      "kllffffffffffFFk",
      "kllffffffffffFFk",
      "kFFFFFFFFFFFFFFk",
      ".kkkkkkkppkkkkk.",
      ".......kpk......",
    ]),
  ]),
});
