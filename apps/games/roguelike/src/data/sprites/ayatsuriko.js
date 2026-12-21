// アヤツリコの絵（16×16、待機 2 コマ）。両手の糸をたぐる仮面の人形使い。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const AYATSURIKO_SPRITE = mirrored({ h: "#4a2c5c", H: "#7a4c94", w: "#fff0e8", c: "#4af0d0", e: "#0d0d14", r: "#e83a5a", m: "#c8407c", M: "#7c2454", y: "#ffd860", t: "#d8d4ff" }, {}, `
  t...kkkk
  t..kHHHH
  t.kHhhhh
  t.khhhww
  t.khhwww
  t.khwwkk
  t.khwkce
  t.khwwkk
  kkkhkwww
  kwwkkkrr
  kwwmmkkk
  .kkmMmyy
  ..kmMmmy
  ..kMMmmm
  .kMMMmmm
  .kkkkkkk
`, 3);
