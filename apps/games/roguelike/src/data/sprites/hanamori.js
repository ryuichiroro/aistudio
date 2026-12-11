// ハナモリの絵（16×16、待機 2 コマ）。花の顔をした番人。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", l: "#4a8a3a", L: "#2e5a22", p: "#ff8ac0", P: "#c05a8a", y: "#ffe06a",
});

export const HANAMORI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      "....kkppppkk....",
      "...kpppPPpppk...",
      "..kppkyyyykppk..",
      "..kPkyykkyykPk..",
      "..kPkyyyyyykPk..",
      "...kpkkyykkpk...",
      "....kkpPPpkk....",
      "......klk.......",
      "..kkk.klk.kkk...",
      ".klllkklkklllk..",
      "..kLLllllllLk...",
      "...kkLLLLLkk....",
      "....kkkkkkk.....",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      "......kkkk......",
      "....kkppppkk....",
      "...kpppPPpppk...",
      "..kppkyyyykppk..",
      "..kPkyykkyykPk..",
      "..kPkyyyyyykPk..",
      "...kpkkyykkpk...",
      "....kkpPPpkk....",
      "......klk.......",
      "..kkk.klk.kkk...",
      ".klllkklkklllk..",
      "..kLLllllllLk...",
      "...kkLLLLLkk....",
      "....kkkkkkk.....",
    ]),
  ]),
});
