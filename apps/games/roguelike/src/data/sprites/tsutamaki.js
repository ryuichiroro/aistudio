// ツタマキの絵（16×16、待機 2 コマ）。目のある動くツタの塊。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", v: "#4f8a3a", V: "#2e5a22", l: "#8fcf5a", e: "#f0e080",
});

export const TSUTAMAKI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, v: "#8a5a3a", V: "#5a3a22", l: "#e0a050" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "...kk.....kk....",
      "..klk....klk....",
      "..kvk.kk.kvk....",
      "...kvkvvkvk.....",
      "...kvvvvvvvk....",
      "..kvvlvvvlvvk...",
      ".kvvekvvvekvvk..",
      ".kvvvvvvvvvvVk..",
      ".kVvvlvvvvlvVVk.",
      ".kVVvvvvvvvvVVk.",
      "..kVVVVVVVVVVk..",
      ".kvk.kVVVVk.kvk.",
      ".kk...kkkk...kk.",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "...kk.....kk....",
      "..klk....klk....",
      "..kvk.kk.kvk....",
      "...kvkvvkvk.....",
      "...kvvvvvvvk....",
      "..kvvlvvvlvvk...",
      ".kvvekvvvekvvk..",
      ".kvvvvvvvvvvVk..",
      ".kVvvlvvvvlvVVk.",
      ".kVVvvvvvvvvVVk.",
      "..kVVVVVVVVVVk..",
      ".kvk.kVVVVk.kvk.",
      ".kk...kkkk...kk.",
      "................",
    ]),
  ]),
});
