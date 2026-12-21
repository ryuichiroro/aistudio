// ツタマキの絵（16×16、待機 2 コマ）。ぐるぐる巻いたツタの塊。すき間の闇から目がのぞく。
import { posed } from "./mirror.js";

export const TSUTAMAKI_SPRITE = posed({ G: "#2f6a34", g: "#4f9c40", l: "#8fd45a", e: "#ffe07a" }, { G: "#6a4020", g: "#a86a34", l: "#e0a458", e: "#8af0ff" }, `
  ..kk............
  .kllk....kkkk...
  .kglkkkkkllggk..
  ..kkllllgkkkgk..
  ..klggggggGk.k..
  .klgkkkkkggGk...
  .kgkkkkkkkgGGk..
  klgkekkekkgkkGk.
  kggkekkekkgglkk.
  kGggkkkkkgglgGk.
  klkGgggggglgGGk.
  kgllkkkkllgGGkkk
  .kggllllggGGkllk
  kkkGggggGGkkkglk
  kllkkkkkkkgllgk.
  .kkk....kkkkkk..
`, { 0: "................", 1: "..kk.....kkkk...", 2: ".kllkkkkkllggk..", 7: "klgkkkkkkkgkkGk.", 15: ".kkk.....kkkkk.." });
