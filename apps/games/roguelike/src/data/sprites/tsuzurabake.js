// ツヅラバケの絵（16×16、待機 2 コマ）。ふたを開けて牙と舌を見せる葛籠。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const TSUZURABAKE_SPRITE = mirrored({ l: "#dca858", b: "#a8703a", B: "#6e4422", g: "#ffd860", t: "#fff4dc", y: "#ffe04a", r: "#e8486a", R: "#a02848" }, {}, `
  ..kkkkkk
  .kllllll
  kbbbbbbb
  kBggBBBB
  kBggBBBB
  kkkkkkkk
  ktktktkt
  kyykkkkk
  kkyykkkk
  kkkkkkrr
  ktktkkrr
  kllllkrr
  kbbbbkrr
  kbggbkrR
  kBggBBkk
  .kkkkkkk
`, 9);
