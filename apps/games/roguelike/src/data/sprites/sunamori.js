// スナモリの絵（16×16、待機 2 コマ）。砂でできた神殿の番兵。

const palette = Object.freeze({
  ".": null, k: "#20160a", y: "#d8b46a", Y: "#a87f42", e: "#7ff0e0", o: "#3f8f98",
});

export const SUNAMORI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, y: "#d08a7a", Y: "#9a5048", e: "#fff08a", o: "#6a4aa0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".....kkkkkk.....",
      "....kyyyyyyk....",
      "...kyykeekyyk...",
      "...kyYkkkkYyk...",
      ".kkkyyyyyyyykkk.",
      "kyyYkYYYYYYkYyyk",
      "kyYYkyyooyykYYyk",
      "kyYkkyooooykkYyk",
      "kYYkkYyooyYkkYYk",
      "kkkk.kYYYYk.kkkk",
      "....kyYyyYyk....",
      "...kyyyyyyyyk...",
      "..kyYyyYyyYyyk..",
      ".kkkkkkkkkkkkkk.",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      ".....kkkkkk.....",
      "....kyyyyyyk....",
      "...kyykeekyyk...",
      "...kyYkkkkYyk...",
      ".kkkyyyyyyyykkk.",
      "kyyYkYYYYYYkYyyk",
      "kyYYkyyooyykYYyk",
      "kyYkkyooooykkYyk",
      "kYYkkYyooyYkkYYk",
      "kkkkkyYYYYykkkkk",
      "...kyyYyyYyyk...",
      "..kyYyyyyyyYyk..",
      ".kkkkkkkkkkkkkk.",
      "................",
    ]),
  ]),
});
