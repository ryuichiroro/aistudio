// ウツシミの絵（16×16、待機 2 コマ）。石の枠の中から顔がにらむ大鏡。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const UTSUSHIMI_SPRITE = mirrored({ s: "#b4a890", S: "#6e6454", a: "#a8e0f4", l: "#f0fcff", b: "#5a9cc8", r: "#e84a8a", e: "#ff3a9a" }, {}, `
  .....kkk
  ...kkssr
  ..kssSkk
  .kssklla
  kssklaaa
  ksSklaaa
  ksSkkkaa
  kssklekk
  ksskaeea
  ksSkaaaa
  ksSkakkk
  kssskbbk
  .kSSkbbb
  ..kSSkkk
  .kkkSSSS
  kkSSSSss
`, 5);
