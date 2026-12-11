// ヒトダマリの絵（16×16、待機 2 コマ）。ゆらめく鬼火のかたまり。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#ff6a3a", y: "#ffd36a",
});

export const HITODAMARI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, f: "#6a8aff", y: "#c8f0ff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "........k.......",
      ".......kfk......",
      "......kffk......",
      ".....kfyfk......",
      "....kfyyffk.....",
      "...kfyyyyffk....",
      "..kfykyyykyfk...",
      "..kfyyyyyyyfk...",
      "..kffyyyyyffk...",
      "...kffyyyffk....",
      "....kfffffk.....",
      ".....kkkkk......",
      "................",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "........k.......",
      ".......kfk......",
      "......kffk......",
      ".....kfyfk......",
      "....kfyyffk.....",
      "...kfyyyyffk....",
      "..kfykyyykyfk...",
      "..kfyyyyyyyfk...",
      "..kffyyyyyffk...",
      "...kffyyyffk....",
      "....kfffffk.....",
      ".....kkkkk......",
      "................",
      "................",
    ]),
  ]),
});
