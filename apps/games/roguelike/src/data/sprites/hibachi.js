// ヒバチの絵（16×16、待機 2 コマ）。熱を帯びた羽虫。羽ばたく。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", w: "#ffffff", o: "#ff7b4a", O: "#c4472a", y: "#ffd75e", v: "#fff0c8",
});

export const HIBACHI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, o: "#b48cff", O: "#7a52c8", y: "#e6d4ff", v: "#d8f4ff" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".kk..........kk.",
      "kvvk..k..k..kvvk",
      "kvvvk..kk..kvvvk",
      ".kvvvkkookkvvvk.",
      "..kvvkooookvvk..",
      "....kwkoowkk....",
      "....kooooook....",
      ".....kyyyyk.....",
      "....koOooOok....",
      "....kyyyyyyk....",
      "....kOooooOk....",
      ".....kyyyyk.....",
      "......kook......",
      ".......kk.......",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......k..k......",
      ".......kk.......",
      ".....kkookk.....",
      ".....kooook.....",
      "....kwkoowkk....",
      ".kk.kooooook.kk.",
      "kvvk.kyyyyk.kvvk",
      "kvvvkoOooOokvvvk",
      ".kvvkyyyyyykvvk.",
      "..kkkOooooOkkk..",
      ".....kyyyyk.....",
      "......kook......",
      ".......kk.......",
      "................",
    ]),
  ]),
});
