// フタツカゲの絵（16×16、待機 2 コマ）。角と爪を持つ影。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const FUTATSUKAGE_SPRITE = mirrored({ d: "#322a5a", D: "#1e183a", a: "#7a68c8", e: "#fff8e8", r: "#ff4a6a", w: "#dcd4f8" }, {}, `
  ..k...kk
  ..kk.kaa
  ..kakadd
  ..kadddd
  ..kadddd
  ..kaeddd
  ..kdeeed
  .kkddddd
  kaakdrkr
  kadkkdrr
  kaddkkkk
  kakdaddd
  kakddadd
  wkwkddDd
  k.kkDkDk
  ...kk.k.
`, 4);
