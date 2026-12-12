// ナオシガニの絵（16×16、待機 2 コマ）。壊れたものを直して回る、カニの形の機械。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", t: "#50b0a0", T: "#307068", g: "#c0c8d0", w: "#ffffff", D: "#808890",
});

export const NAOSHIGANI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, t: "#e07070", T: "#903a48", g: "#f0d890" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".kk..........kk.",
      "kgk.kk....kk.kgk",
      "kgkkgk....kgkkgk",
      "kgggk......kgggk",
      ".kgk........kgk.",
      "..kk.kkkkkk.kk..",
      "...kkttttttkk...",
      "..kttttttttttk..",
      ".kttwkttttkwttk.",
      ".kttkkttttkkttk.",
      ".kTttttwwttttTk.",
      ".kTTttwwwwttTTk.",
      "..kkkkkkkkkkkk..",
      "..kDkkDkkDkkDk..",
      "..kk..kkkk..kk..",
    ]),
    Object.freeze([
      "................",
      "................",
      ".kk..........kk.",
      "kgk.kk....kk.kgk",
      "kgkkgk....kgkkgk",
      "kgggk......kgggk",
      ".kgk.kkkkkk.kgk.",
      "..kkkttttttkkk..",
      "..kttttttttttk..",
      ".kttwkttttkwttk.",
      ".kttkkttttkkttk.",
      ".kTttttwwttttTk.",
      ".kTTttwwwwttTTk.",
      "..kkkkkkkkkkkk..",
      ".kDkkDk..kDkkDk.",
      ".kk..kk..kk..kk.",
    ]),
  ]),
});
