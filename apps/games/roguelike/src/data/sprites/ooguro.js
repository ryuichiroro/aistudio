// オオグロガネ（ボス）の絵（16×16、待機 2 コマ）。鉄の甲虫。ボスは色違いにならないが、絵の形をそろえるため色違いのパレットも持つ。

const palette = Object.freeze({
  ".": null, o: "#08090d", b: "#3a3f4f", h: "#8e97ad", e: "#ff4a3d", l: "#5b6070",
});

export const OOGURO_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, b: "#6b5320", h: "#e8c35a" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      "...o........o...",
      "....o......o....",
      ".....oooooo.....",
      "....obbeebbo....",
      "...oobbbbbboo...",
      "l.ohhhboobhhho.l",
      ".lohbbboobbbhol.",
      "..ohbbboobbbho..",
      "llobbbboobbbboll",
      "..obbbboobbbbo..",
      ".lobbbboobbbbol.",
      "l.oobbboobbboo.l",
      "....oooooooo....",
      "................",
      "................",
    ]),
    Object.freeze([
      "................",
      "..o..........o..",
      "...oo......oo...",
      ".....oooooo.....",
      "....obbeebbo....",
      "...oobbbbbboo...",
      ".lohhhboobhhhol.",
      "l.ohbbboobbbho.l",
      "..ohbbboobbbho..",
      ".lobbbboobbbbol.",
      "l.obbbboobbbbo.l",
      "..obbbboobbbbo..",
      ".loobbboobbbool.",
      "....oooooooo....",
      "................",
      "................",
    ]),
  ]),
});
