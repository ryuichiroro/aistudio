// タメヅチの絵（16×16、待機 2 コマ）。体より大きな鎚を掲げる岩の番人。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { posed } from "./mirror.js";

export const TAMEZUCHI_SPRITE = posed({ w: "#f0f4fa", s: "#a8b0c0", S: "#687084", o: "#9a6a3a", m: "#9a8e80", M: "#5e564c", e: "#ffb03a", l: "#c8bca8" }, {}, `
  kkkkkkkkk.......
  kwwwwwwwsk......
  kwsssssssk......
  ksssssssSkkkkk..
  kSSSSSSSSkllmmk.
  kkkkokkkkllmmmmk
  ...kok.klkmmmkmk
  ...kok.kmekmkemk
  ..kkokkkmmmmmmMk
  .kllmmkkkmkkkmkk
  .kmmmmmkMmmmmmMk
  ..kkokkmMMmmmMmk
  ...kok.kkMMMMkmk
  ...kkk..kMMMMkkk
  .......kmmkkmmk.
  .......kkkkkkkk.
`, { 0: "................", 1: "kkkkkkkkkk......", 2: "kwwwwwwwsk......", 7: "...kok.kmekmkemk", 13: "...kok..kMMMMkkk" });
