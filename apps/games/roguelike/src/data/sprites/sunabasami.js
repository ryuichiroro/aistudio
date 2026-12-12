// スナバサミの絵（16×16、待機 2 コマ）。砂から顔を出す、大あごの虫。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", m: "#f0dca0", b: "#b07a40", B: "#7a5028", w: "#ffffff", s: "#e0c080", S: "#b89858",
});

export const SUNABASAMI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#5a80b0", B: "#304a78", m: "#ffffff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "...kk......kk...",
      "..kmk......kmk..",
      "..kmk......kmk..",
      "..kmmk....kmmk..",
      "...kmmk..kmmk...",
      "...kbmkkkkmbk...",
      "..kbbbbbbbbbbk..",
      ".kbwkbbbbbbkwbk.",
      ".kbkkbbBBbbkkbk.",
      ".kBbbbbbbbbbbBk.",
      "kkBBbbBBBBbbBBkk",
      "kkBkBBbbbbBBkBkk",
      ".sskkBBBBBBkkss.",
      "ssSssssSSssssSss",
      ".sSSSssssssSSSs.",
    ]),
    Object.freeze([
      "................",
      "................",
      "....kk....kk....",
      "...kmk....kmk...",
      "...kmmk..kmmk...",
      "....kmmkkmmk....",
      "...kbmkkkkmbk...",
      "..kbbbbbbbbbbk..",
      ".kbwkbbbbbbkwbk.",
      ".kbkkbbBBbbkkbk.",
      ".kBbbbbbbbbbbBk.",
      "kkBBbbBBBBbbBBkk",
      "kkBkBBbbbbBBkBkk",
      ".sskkBBBBBBkkss.",
      "sSssssSssSssssSs",
      "ssSSSssssssSSSss",
    ]),
  ]),
});
