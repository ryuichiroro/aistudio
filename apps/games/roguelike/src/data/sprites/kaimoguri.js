// カイモグリの絵（16×16、待機 2 コマ）。殻を閉じて眠る貝。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", s: "#d9c7a8", S: "#9e8a68", p: "#bfa98a", P: "#86724f",
});

export const KAIMOGURI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, s: "#f0b8d0", S: "#b07890", p: "#e0a0bc", P: "#a06080" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....kkkkkk.....",
      "...kkssSssSkk...",
      "..ksSssSssSssk..",
      ".ksssSssSssSssk.",
      ".kSSSSSSSSSSSSk.",
      ".kkkkkkkkkkkkkk.",
      ".kpppppppppppPk.",
      "..kPPPPPPPPPPk..",
      "...kkkkkkkkkk...",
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
      ".....kkkkkk.....",
      "...kkssSssSkk...",
      "..ksSssSssSssk..",
      ".ksssSssSssSssk.",
      ".kSSSSSSSSSSSSk.",
      ".kkkkkkkkkkkkkk.",
      ".kpppppppppppPk.",
      "..kPPPPPPPPPPk..",
      "...kkkkkkkkkk...",
      "................",
    ]),
  ]),
});
