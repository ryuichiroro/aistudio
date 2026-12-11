// ワカレモチの絵（16×16、待機 2 コマ）。真ん中にくびれのある大きな餅。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#140d12", w: "#ffffff", f: "#f2e6ea", F: "#c9a9b6", l: "#ffffff", p: "#e889a8",
});

export const WAKAREMOCHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      ".....kkkkkk.....",
      "...kkllffffkk...",
      "..klllffpffffk..",
      ".klllfffFfffffk.",
      "klllffffpffffffk",
      "kllfwfwfFfwfwffk",
      "kFffkfkfpfkfkfFk",
      "kFFfffffFffffFFk",
      ".kFffpffpffpfFk.",
      "..kFFfffFffFFk..",
      "...kkFFFpFFkk...",
      ".....kkkkkk.....",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....kkkkkk.....",
      "...kklffpffkk...",
      "..kllfffFffffk..",
      ".kllffffpfffffk.",
      "kllfwfwfFfwfwffk",
      "kFffkfkfpfkfkfFk",
      "kFffffffFfffffFk",
      ".kFffpffpffpfFk.",
      "..kFffffFfffFk..",
      "...kkFFFpFFkk...",
      ".....kkkkkk.....",
    ]),
  ]),
});
