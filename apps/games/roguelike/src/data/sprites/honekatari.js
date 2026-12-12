// ホネカタリの絵（16×16、待機 2 コマ）。宙に浮いて語りかける頭の骨。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#e8e0d0", S: "#b0a890", r: "#ff5a90", p: "#8a6ad0",
});

export const HONEKATARI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, w: "#d0b060", S: "#8a6a30", r: "#5ac8ff", p: "#4a90b0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "....kkkkkkkk....",
      "...kwwwwwwwwk...",
      "..kwwwwwwwwwwk..",
      "..kwwwwwwwwwwk..",
      "..kwkkkwwkkkwk..",
      "..kwkrkwwkrkwk..",
      "..kwkkkwwkkkwk..",
      "..kSwwwkkwwwSk..",
      "...kSwwwwwwSk...",
      "...kwkwkkwkwk...",
      "...kwkwkkwkwk...",
      "....kkkkkkkk....",
      "...pp..pp..p....",
      "....p...pp......",
      "................",
    ]),
    Object.freeze([
      "................",
      "....kkkkkkkk....",
      "...kwwwwwwwwk...",
      "..kwwwwwwwwwwk..",
      "..kwwwwwwwwwwk..",
      "..kwkkkwwkkkwk..",
      "..kwkrkwwkrkwk..",
      "..kwkkkwwkkkwk..",
      "..kSwwwkkwwwSk..",
      "...kSwwwwwwSk...",
      "...kwkwkkwkwk...",
      "...kkkkkkkkkk...",
      "...kwkwkkwkwk...",
      "....kkkkkkkk....",
      "....p..pp..pp...",
      "......pp...p....",
    ]),
  ]),
});
