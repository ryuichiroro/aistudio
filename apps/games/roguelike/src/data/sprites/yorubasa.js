// ヨルバサの絵（16×16、待機 2 コマ = 羽ばたき）。夜のコウモリ。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", b: "#4a3a5a", m: "#6a4a7a", r: "#ff4a5a", w: "#ffffff",
});

export const YORUBASA_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#3a5a4a", m: "#5a8a6a", r: "#ffe04a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      ".k............k.",
      ".kk..........kk.",
      ".kmk..k..k..kmk.",
      ".kmmk.kkkk.kmmk.",
      ".kmmmkbbbbkmmmk.",
      "..kmmkrbbrkmmk..",
      "...kmkbbbbkmk...",
      "....kkbwwbkk....",
      ".....kbbbbk.....",
      "......kkkk......",
      "................",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "......k..k......",
      "......kkkk......",
      ".....kbbbbk.....",
      "....kkrbbrkk....",
      "..kkmkbbbbkmkk..",
      ".kmmmkbwwbkmmmk.",
      "kmmmk.kbbk.kmmmk",
      "kmmk..kkkk..kmmk",
      "kk............kk",
      "................",
      "................",
      "................",
    ]),
  ]),
});
