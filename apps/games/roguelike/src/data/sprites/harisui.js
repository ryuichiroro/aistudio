// ハリスイの絵（16×16、待機 2 コマ）。背中に水晶の針を背負った獣のような石。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", c: "#c0f0ff", C: "#60a8d8", s: "#8a8aa0", S: "#5a5a70", w: "#ffffff",
});

export const HARISUI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, c: "#ffd0e8", C: "#d060a0", s: "#a09078", S: "#6a5a48" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".......kk.......",
      "...k..kcck..k...",
      "..kck.kcck.kck..",
      "..kckkcCCckkck..",
      "..kcCkcCCckCck..",
      ".kkcCcCCCCcCckk.",
      "kckCCcCCCCcCCkck",
      "kcCkCcCCCCcCkCck",
      "kkCCkkkkkkkkCCkk",
      ".kkksSssssSskkk.",
      ".kswksssssskwsk.",
      ".kskksssssskksk.",
      ".kssssskksssssk.",
      "..kssSSSSSSssk..",
      "..kkkkkkkkkkkk..",
    ]),
    Object.freeze([
      "................",
      "................",
      ".......kk.......",
      "...k..kcck..k...",
      "..kck.kcck.kck..",
      "..kckkcCCckkck..",
      "..kcCkcCCckCck..",
      ".kkcCcCCCCcCckk.",
      "kcCkCcCCCCcCkCck",
      "kkCCkkkkkkkkCCkk",
      ".kkksSssssSskkk.",
      ".kswksssssskwsk.",
      ".kskksssssskksk.",
      ".kssssskksssssk.",
      "..kssSSSSSSssk..",
      "..kkkkkkkkkkkk..",
    ]),
  ]),
});
