// ツヅラバケの絵（16×16、待機 2 コマ）。歯をむく葛籠。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", c: "#a07a40", C: "#6a4a22", s: "#4a3a2a", t: "#f0f0e0", e: "#ffd34a", m: "#5a1a1a",
});

export const TSUZURABAKE_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "................",
      "..kkkkkkkkkkkk..",
      "..kcCcCcCcCcCk..",
      "..kCcCcCcCcCck..",
      "..kssssssssssk..",
      "..kcekcCcCkeck..",
      "..ktktktktktkk..",
      "..kmmmmmmmmmmk..",
      "..ktkkktkktktk..",
      "..kCcCcCcCcCck..",
      "..kcCcCcCcCcCk..",
      "..kssssssssssk..",
      "..kCCCCCCCCCCk..",
      "..kkkkkkkkkkkk..",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "................",
      "..kkkkkkkkkkkk..",
      "..kcCcCcCcCcCk..",
      "..kCcCcCcCcCck..",
      "..kssssssssssk..",
      "..kcekcCcCkeck..",
      "..ktktktktktkk..",
      "..kmmmmmmmmmmk..",
      "..ktkkktkktktk..",
      "..kCcCcCcCcCck..",
      "..kcCcCcCcCcCk..",
      "..kssssssssssk..",
      "..kCCCCCCCCCCk..",
      "..kkkkkkkkkkkk..",
    ]),
  ]),
});
