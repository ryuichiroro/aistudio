// トモシムシの絵（16×16、待機 2 コマ）。おしりに灯りをともす羽虫。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", B: "#4a3a5a", b: "#8a7aa0", w: "#ffffff", l: "#c8e0e8", y: "#ffd84a", Y: "#fff6b0",
});

export const TOMOSHIMUSHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, y: "#5affc0", Y: "#d8fff0", b: "#c07060", B: "#6a3030" }),
  frames: Object.freeze([
    Object.freeze([
      "....k......k....",
      ".....k....k.....",
      ".....kkkkkk.....",
      "....kBBBBBBk....",
      "....kBwkkwBk....",
      "....kBkkkkBk....",
      ".kkkkBBBBBBkkkk.",
      "kllwkbbbbbbkwllk",
      "kllllkbbbbkllllk",
      ".klllkBBBBklllk.",
      "..kkkkyyyykkkk..",
      "....kyYYYYyk....",
      "....kyYYYYyk....",
      "....kyyYYyyk....",
      ".....kyyyyk.....",
      "......kkkk......",
    ]),
    Object.freeze([
      "....k......k....",
      ".....k....k.....",
      ".....kkkkkk.....",
      "....kBBBBBBk....",
      "....kBwkkwBk....",
      "....kBkkkkBk....",
      "....kBBBBBBk....",
      "..kkkbbbbbbkkk..",
      ".kllkkbbbbkkllk.",
      "kllwlkBBBBklwllk",
      "kllkkkyyyykkkllk",
      ".kk.kyyYYyyk.kk.",
      "....kyyYYyyk....",
      "....kyyyyyyk....",
      ".....kyyyyk.....",
      "......kkkk......",
    ]),
  ]),
});
