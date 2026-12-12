// ミハリメの絵（16×16、待機 2 コマ）。空に浮かぶ、大きなレンズの見張り機械。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", a: "#a8b0c0", A: "#687088", c: "#e03a3a", C: "#ffb090", r: "#ff5040", y: "#80e0ff",
});

export const MIHARIME_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, a: "#d8c080", A: "#8a7038", c: "#3060e0", C: "#a0d8ff", r: "#50a0ff", y: "#ffd060" }),
  frames: Object.freeze([
    Object.freeze([
      ".......kk.......",
      ".......rr.......",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kaaaaaaaak...",
      "..kaakkkkkkaak..",
      ".kkakcccccckakk.",
      "kakakcCCCCckakak",
      "kAkakcCkkCckakAk",
      "kakakccCCcckakak",
      ".kkakcccccckakk.",
      "..kAAkkkkkkAAk..",
      "...kAAAAAAAAk...",
      "....kkkkkkkk....",
      "......yyyy......",
      ".......yy.......",
    ]),
    Object.freeze([
      ".......kk.......",
      ".......AA.......",
      ".......kk.......",
      "....kkkkkkkk....",
      "...kaaaaaaaak...",
      "..kaakkkkkkaak..",
      ".kkakcccccckakk.",
      "kakakcCCCCckakak",
      "kAkakcCkkCckakAk",
      "kakakccCCcckakak",
      ".kkakcccccckakk.",
      "..kAAkkkkkkAAk..",
      "...kAAAAAAAAk...",
      "....kkkkkkkk....",
      ".......yy.......",
      "................",
    ]),
  ]),
});
