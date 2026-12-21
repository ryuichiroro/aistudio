// ワカレモチの絵（16×16、待機 2 コマ）。割れ目をはさんで 2 つの顔が怒る大餅。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const WAKAREMOCHI_SPRITE = mirrored({ w: "#fff8f4", s: "#ecd4dc", S: "#c49aac", p: "#f58aa8", P: "#d05c84", e: "#d8304a", v: "#7a1c34" }, {}, `
  ...kkkk.
  .kkwwwwk
  .kwwwwwp
  kwwwwwwp
  kwkwwwkp
  kwekwkep
  kwwwwwwp
  kwkkkkwP
  kwkvvkwP
  kwwkkwwP
  kswwwwwP
  kswwwwwP
  kssswwsP
  kSssssss
  .kSSSSSS
  ..kkkkkk
`, 10);
