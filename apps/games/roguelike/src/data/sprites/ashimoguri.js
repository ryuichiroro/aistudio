// アシモグリの絵（16×16、待機 2 コマ）。大きな爪のモグラ。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", f: "#6a5040", F: "#4a3428", n: "#ff8aa0", c: "#e8e0c8", d: "#8a6a4a",
});

export const ASHIMOGURI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      ".....kkkkkk.....",
      "...kkffffffkk...",
      "..kffffffffffk..",
      "..kfkfffffkffk..",
      ".kfffffnnffffFk.",
      ".kFffffffffffFk.",
      "kcckFffffffFkcck",
      "kckkFFFFFFFFkkck",
      ".k..kkkkkkkk..k.",
      "................",
      "..d.d.d..d.d.d..",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      ".....kkkkkk.....",
      "...kkffffffkk...",
      "..kffffffffffk..",
      "..kfkfffffkffk..",
      ".kfffffnnffffFk.",
      ".kFffffffffffFk.",
      "kcckFffffffFkcck",
      "kckkFFFFFFFFkkck",
      ".k..kkkkkkkk..k.",
      "................",
      "..d.d.d..d.d.d..",
      "................",
    ]),
  ]),
});
