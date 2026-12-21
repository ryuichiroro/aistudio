// ヨビガネの絵（16×16、待機 2 コマ）。怒った顔が浮かぶ金の釣鐘。中ボス専用（色違いにならないので shinyPalette は同じ）。
import { mirrored } from "./mirror.js";

export const YOBIGANE_SPRITE = mirrored({ l: "#fff0a0", y: "#e8b83c", Y: "#a87420", e: "#ff4a2a", r: "#c83a2a" }, {}, `
  .....kkk
  .....kYk
  ....kkYY
  ...klyyy
  ..klyyyy
  ..klyyyY
  ..kYYYYY
  .klkkyyy
  .klykkky
  .klyeeyy
  .klyyyyy
  .klykkkk
  klyykrrr
  klyyykkk
  kYYYYYYY
  kkkkkkkk
`, 5);
