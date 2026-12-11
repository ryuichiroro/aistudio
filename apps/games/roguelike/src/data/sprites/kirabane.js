// キラバネの絵（16×16、待機 2 コマ = 羽ばたき）。水晶の羽の虫。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#ffffff", l: "#b8e4ff", b: "#6a5ad0", B: "#3e3290", e: "#f0f0ff",
});

export const KIRABANE_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, l: "#ffd0f0", b: "#d0a020", B: "#8a6a10" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "..kk........kk..",
      ".kwlk......klwk.",
      ".kllwk....kwllk.",
      "..klllk..klllk..",
      "...kllkkkkllk...",
      "....kkbbbbkk....",
      "....kbebbebk....",
      "....kbbbbbbk....",
      ".....kBbbBk.....",
      ".....kbBBbk.....",
      "......kBBk......",
      ".......kk.......",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....kkbbbbkk....",
      ".kk.kbebbebk.kk.",
      "kwlkkbbbbbbkklwk",
      "kllwkkBbbBkkwllk",
      ".kllkkbBBbkkllk.",
      "..kk..kBBk..kk..",
      ".......kk.......",
      "................",
      "................",
      "................",
    ]),
  ]),
});
