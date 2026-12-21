// トゲミの絵（16×16、待機 2 コマ）。怒った顔の、大きな棘の実がなる株。
import { mirrored } from "./mirror.js";

export const TOGEMI_SPRITE = mirrored({ r: "#e04858", R: "#a02840", h: "#ff9a90", w: "#fff0d0", g: "#58b050", G: "#2f7038", y: "#ffe07a" }, { r: "#4a8ae8", R: "#2a50a8", h: "#a0d0ff", g: "#c8a040", G: "#80601c" }, `
  .......w
  ..w..kkk
  ...kkhrr
  ..khhrrr
  w.khrrrr
  .khrrrrr
  .krryrrr
  wkrryyrr
  .krrrrkk
  ..kRrkww
  .w.kRRRR
  ....kkkg
  .kkk..kg
  kgggkkkg
  kGGgggGG
  .kkkkkkk
`, 11);
