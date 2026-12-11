// マルノミガメの絵（16×16、待機 2 コマ）。大きな口のカメ。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", s: "#4a7a5a", S: "#2e5a3e", p: "#8aba7a", b: "#c0a070", m: "#7a2a2a", w: "#ffffff",
});

export const MARUNOMIGAME_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "....kkkkkk......",
      "...kspspspk.....",
      "..kspSpSpSpk.kk.",
      ".kspSpSpSpSpkbbk",
      ".kSSSSSSSSSSkwbk",
      ".kbbbbbbbbbbkmmk",
      ".kbkkbbbbkkbkbbk",
      "..kbk.kkkk.kbk..",
      "..kkk......kkk..",
      "................",
      "................",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "....kkkkkk......",
      "...kspspspk.....",
      "..kspSpSpSpk.kk.",
      ".kspSpSpSpSpkbbk",
      ".kSSSSSSSSSSkwbk",
      ".kbbbbbbbbbbkmmk",
      ".kbkkbbbbkkbkbbk",
      "..kbk.kkkk.kbk..",
      "..kkk......kkk..",
      "................",
      "................",
      "................",
      "................",
    ]),
  ]),
});
