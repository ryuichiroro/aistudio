// ネホリの絵（16×16、待機 2 コマ）。大きな前足で根を抱えてかじる、立ち姿の小さな獣（しっぽつき）。

const palette = Object.freeze({
  ".": null, k: "#1a120e", b: "#ecdcb8", B: "#b08a5e", e: "#120c0a", n: "#e08a8a", w: "#fffaf0", c: "#d8b890", r: "#6f8a3c",
});

export const NEHORI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#e8f0f8", B: "#7f9cc0", c: "#b4cce4", r: "#b0506a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "...kk..kk.......",
      "..knBkkBnk......",
      "..kBBBBBBk......",
      "..kBeBBeBk......",
      "..kBBnnBBk...kk.",
      "...kBwwBk...kBk.",
      "..kBkrrkBk..kBk.",
      "rrrcrrrrcrrrkBk.",
      "..kccbbcck.kBk..",
      "..kcbbbbckkBk...",
      "..kBbbbbBBBk....",
      "...kBbbBkkk.....",
      "..kcck.kcck.....",
      "..kkkk.kkkk.....",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "...kk..kk.......",
      "..knBkkBnk......",
      "..kBBBBBBk......",
      "..kBeBBeBk..kk..",
      "..kBBnnBBk.kBk..",
      "...kBwwBk..kBk..",
      "rr.kBrrBkrr.kBk.",
      ".rrcrrrrcrrrkBk.",
      "..kccbbcckkBk...",
      "..kBbbbbBBBk....",
      "...kBbbBkkk.....",
      "..kcck.kcck.....",
      "..kkkk.kkkk.....",
    ]),
  ]),
});
