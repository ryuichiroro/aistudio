// イトマキグモの絵（16×16、待機 2 コマ）。糸を巻いた腹と太い脚を持つ大グモ。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const ITOMAKIGUMO_SPRITE = mirrored({ d: "#4a3a66", m: "#7a64a4", a: "#e4e6f4", A: "#9ca2c8", e: "#ff4a4a", l: "#fff4e0" }, {}, `
  .....kkk
  .kk.kaaa
  kmmkkAAa
  kmkkaaAA
  kmkkAAaa
  .kmkkkkk
  kkkmkddd
  kmmmkded
  kmkkeedd
  kmkkdeed
  kk.kdddd
  .kkkkddd
  kmmkmklk
  kmkkkklk
  kmk...k.
  kk......
`, 4);
