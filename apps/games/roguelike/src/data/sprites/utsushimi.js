// ウツシミの絵（16×16、待機 2 コマ）。目のある石の鏡。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#8a8070", F: "#5a5248", g: "#b8e0f0", G: "#7ab0d0", h: "#ffffff", e: "#ff4ad0",
});

export const UTSUSHIMI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      "....kkffffkk....",
      "...kfFggggFfk...",
      "..kfFgghggGFfk..",
      "..kfghgggGGGfk..",
      "..kfgekggkeGfk..",
      "..kfggggGGGGfk..",
      "..kfFgGGGGGFfk..",
      "...kfFGGGGFfk...",
      "....kkffffkk....",
      "......kffk......",
      ".....kFFFFk.....",
      "....kFFFFFFk....",
      "....kkkkkkkk....",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      "....kkffffkk....",
      "...kfFggggFfk...",
      "..kfFgghggGFfk..",
      "..kfghgggGGGfk..",
      "..kfgekggkeGfk..",
      "..kfggggGGGGfk..",
      "..kfFgGGGGGFfk..",
      "...kfFGGGGFfk...",
      "....kkffffkk....",
      "......kffk......",
      ".....kFFFFk.....",
      "....kFFFFFFk....",
      "....kkkkkkkk....",
    ]),
  ]),
});
