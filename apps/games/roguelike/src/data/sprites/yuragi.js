// ユラギの絵（16×16、待機 2 コマ）。揺らめく影の火。中ボス専用（色違いにならないので shinyPalette は同じ）。

const palette = Object.freeze({
  ".": null, k: "#0c0816", w: "#e8f0ff", f: "#6a4ad0", F: "#3a2690", l: "#b8a0ff", p: "#2a1a60",
});

export const YURAGI_SPRITE = Object.freeze({
  palette,
  shinyPalette: palette,
  frames: Object.freeze([
    Object.freeze([
      "................",
      "......kkkk......",
      "....kkffpfkk....",
      "...kffffffFFk...",
      "..kfffllllFFFk..",
      "..kffllllllFFk..",
      "..kffllllllFFk..",
      "..kfflwlllwFFk..",
      "..kfflklllkFFk..",
      "..kfffllllFFFk..",
      "...kffffffFFk...",
      "..kffffffffk....",
      "...kffffffk.....",
      "....kffffk......",
      ".....kkppk......",
      ".......kk.......",
    ]),
    Object.freeze([
      "................",
      "......kkkk......",
      "....kkffffkk....",
      "...kffffpfFFk...",
      "..kfffllllFFFk..",
      "..kffllllllFFk..",
      "..kffllllllFFk..",
      "..kfflwlllwFFk..",
      "..kfflklllkFFk..",
      "..kfffllllFFFk..",
      "...kffffffFFk...",
      "..kffffffffk....",
      "...kkffffffk....",
      ".....kkffffk....",
      ".......kppk.....",
      "........kk......",
    ]),
  ]),
});
