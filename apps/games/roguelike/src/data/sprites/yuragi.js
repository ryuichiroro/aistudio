// ユラギの絵（16×16、待機 2 コマ）。鋭い目の揺らめく影の火。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const YURAGI_SPRITE = mirrored({ P: "#4a2ca0", p: "#7a4ae0", l: "#b89cff", w: "#f0e8ff", e: "#4af0e0" }, {}, `
  ......k.
  ..k..kpk
  .kpk.kpp
  .kpkkppp
  kppkpppl
  kpPpplll
  kPpplllw
  kPpkklww
  kPplkkkw
  kPplleew
  kPpplllw
  kPPpplkk
  .kPPpplk
  .kPkPPpp
  ..k.kPPp
  .....kkk
`, 3);
