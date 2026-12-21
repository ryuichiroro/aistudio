// マルノミガメの絵（16×16、待機 2 コマ）。甲羅いっぱいに大口を開けたカメ。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const MARUNOMIGAME_SPRITE = mirrored({ l: "#a8e088", g: "#5ca45c", G: "#2f6a48", s: "#dcb884", S: "#a07a4c", y: "#ffe04a", w: "#fff8e8", v: "#6a1428", r: "#e85a70" }, {}, `
  ...kkkkk
  .kklgkll
  .klgkggg
  kggkgggg
  kGkGkggg
  kkGGGkkk
  kGGkkkkk
  kkksssss
  .ksskkss
  kkssyyks
  kkkkkkkk
  skkwkwkw
  skvvvvvv
  skvvvrrr
  kkkwkwkw
  SSkkSSSS
`, 3);
