// フタツカゲの絵（16×16、待機 2 コマ）。目だけが白い影。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", s: "#2a2440", S: "#1a1430", e: "#ffffff", m: "#ff6a8a",
});

export const FUTATSUKAGE_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      ".....kssssk.....",
      "....kssssssk....",
      "....ksekkesk....",
      "....kssmmssk....",
      ".....kssssk.....",
      "...kkssssssk....",
      "..ksssssssssk...",
      "..kskssssssksk..",
      "..kk.kssssk.kk..",
      ".....kSssSk.....",
      ".....kSkkSk.....",
      ".....kk..kk.....",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      ".....kssssk.....",
      "....kssssssk....",
      "....ksekkesk....",
      "....kssmmssk....",
      ".....kssssk.....",
      "...kkssssssk....",
      "..ksssssssssk...",
      "..kskssssssksk..",
      "..kk.kssssk.kk..",
      ".....kSssSk.....",
      ".....kSkkSk.....",
      ".....kk..kk.....",
      "................",
    ]),
  ]),
});
