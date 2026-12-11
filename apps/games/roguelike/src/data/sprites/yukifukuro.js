// ユキフクロの絵（16×16、待機 2 コマ）。雪色のフクロウ。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#f4f8ff", W: "#b8c8dc", y: "#ffd34a", b: "#e8a040",
});

export const YUKIFUKURO_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, w: "#fff0f4", W: "#dcb8c8", y: "#7affb0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "...kk......kk...",
      "...kwk....kwk...",
      "...kwwkkkkwwk...",
      "..kwwwwwwwwwwk..",
      "..kwkyykkyykwk..",
      "..kwkykwwkykwk..",
      "..kwwkkbbkkwwk..",
      ".kWwwwwbwwwwWk..",
      ".kWwWwwwwwWwWk..",
      ".kWWwWwwWwWWk...",
      "..kWWWWWWWWk....",
      "...kbkkkkbk.....",
      "....k....k......",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "...kk......kk...",
      "...kwk....kwk...",
      "...kwwkkkkwwk...",
      "..kwwwwwwwwwwk..",
      "..kwkyykkyykwk..",
      "..kwkykwwkykwk..",
      "..kwwkkbbkkwwk..",
      ".kWwwwwbwwwwWk..",
      ".kWwWwwwwwWwWk..",
      ".kWWwWwwWwWWk...",
      "..kWWWWWWWWk....",
      "...kbkkkkbk.....",
      "....k....k......",
      "................",
    ]),
  ]),
});
