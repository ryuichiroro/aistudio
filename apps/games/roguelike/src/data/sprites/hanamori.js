// ハナモリの絵（16×16、待機 2 コマ）。大きな花びらに囲まれた顔の番人。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const HANAMORI_SPRITE = mirrored({ p: "#ff8ac0", P: "#c84f88", y: "#ffe070", g: "#5cb048", G: "#2f7434", l: "#a4e070", w: "#ffd8ec" }, {}, `
  ....kk..
  ..kkwpkk
  .kwppkpp
  .kpppkPP
  kkkppkkk
  kwpkkyyy
  kppkyyyy
  kPpkykyy
  .kkkykyy
  .kPPkyyk
  ..kkkkkk
  .kkgkggl
  kllkkgll
  kgllkggg
  .kGggGGG
  ..kkkkkk
`, 10);
