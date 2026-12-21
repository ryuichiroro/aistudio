// アシモグリの絵（16×16、待機 2 コマ）。大きな爪で土から飛び出す獣。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const ASHIMOGURI_SPRITE = mirrored({ m: "#8a6448", M: "#553826", a: "#d8a880", p: "#ff8aa0", w: "#fff4dc", e: "#ff4a3a", t: "#fff4dc", r: "#a02840", d: "#c08850", D: "#7a5028" }, {}, `
  .....kkk
  ...kkmmm
  ..kmmmmm
  ..kmkkmm
  ..kmmekm
  .k.kmmaa
  kwkwkmap
  kwkwkmap
  kwwwkakk
  kmmmktkt
  kmmmmkrr
  kMmmmktk
  .kMMmmkk
  kkkkMMMM
  kddDkkkk
  DDdddDdd
`, 2);
