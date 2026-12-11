// タメヅチの絵（16×16、待機 2 コマ）。鎚を担ぐ岩の番人。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", r: "#7a7068", R: "#4a4440", h: "#8a6a4a", H: "#c0c0c8", e: "#ffb04a",
});

export const TAMEZUCHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".kkkk...........",
      "kHHHHk..........",
      "kHHHHk.kkkkkk...",
      ".kkkk.krrrrrrk..",
      "..kh.krekkerRk..",
      "..kh.krrrrrrRk..",
      "..khkkRrrrrRRkk.",
      "..kkrrrRRRRRrrk.",
      "...krrkrrrrkrrk.",
      "...kRRkRRRRkRRk.",
      "....kk.kRRk.kk..",
      ".......kRRk.....",
      "......kRRRRk....",
      "......kkkkkk....",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      ".kkkk...........",
      "kHHHHk..........",
      "kHHHHk.kkkkkk...",
      ".kkkk.krrrrrrk..",
      "..kh.krekkerRk..",
      "..kh.krrrrrrRk..",
      "..khkkRrrrrRRkk.",
      "..kkrrrRRRRRrrk.",
      "...krrkrrrrkrrk.",
      "...kRRkRRRRkRRk.",
      "....kk.kRRk.kk..",
      ".......kRRk.....",
      "......kRRRRk....",
      "......kkkkkk....",
    ]),
  ]),
});
