// カラヨロイの絵（16×16、待機 2 コマ）。中身のない甲冑。のぞき穴が光る。

const palette = Object.freeze({
  ".": null, k: "#0d0d14", a: "#9aa0b0", A: "#5a6070", p: "#c03040", g: "#7affd0",
});

export const KARAYOROI_SPRITE = Object.freeze({
  palette,
  shinyPalette: Object.freeze({ ...palette, a: "#d8b060", A: "#8a6a2a", p: "#3060c0", g: "#ff6ad0" }),
  frames: Object.freeze([
    Object.freeze([
      "................",
      ".......kk.......",
      "......kppk......",
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "....kakkkkak....",
      "....kkgkkgkk....",
      "....kaaaaaak....",
      "..kkkkaaaakkkk..",
      ".kaAkaaaaaakAak.",
      ".kAAkaAaaAakAAk.",
      ".kkk.kaaaaak.kkk",
      ".....kaAAak.....",
      ".....kak.kak....",
      ".....kkk.kkk....",
      "................",
    ]),
    Object.freeze([
      "................",
      "................",
      ".......kk.......",
      "......kppk......",
      ".....kkkkkk.....",
      "....kaaaaaak....",
      "....kakkkkak....",
      "....kkgkkgkk....",
      "....kaaaaaak....",
      "..kkkkaaaakkkk..",
      ".kaAkaaaaaakAak.",
      ".kAAkaAaaAakAAk.",
      ".kkk.kaaaaak.kkk",
      ".....kaAAak.....",
      ".....kak.kak....",
      ".....kkk.kkk....",
    ]),
  ]),
});
