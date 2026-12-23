// ツチクレの絵（16×16、待機 2 コマ）。土の塊から生まれた小さな人形。頭に双葉。
import { mirrored } from "./mirror.js";

export const TSUCHIKURE_SPRITE = mirrored({ h: "#d09a62", C: "#b07a48", c: "#8a5a34", d: "#5e3a20", D: "#3f2616", e: "#ffd35a", g: "#4f8a3a", G: "#8fcf58" },
    { h: "#bccbe6", C: "#9aaccc", c: "#6a7a9a", d: "#414e68", D: "#2b3448", g: "#a8438c", G: "#f08ccb" }, `
    ....kkk.
    ...kGGgk
    ....kkkg
    ...kkkhh
    ..khhCCC
    .khCCCcc
    .kCDDccc
    .kCDecCc
    .kcccccD
    .kkdcccc
    khCkkddd
    kCcdkhCc
    kcddkCcd
    .kkkkccc
    ...kcddk
    ...kkkkk
  `, 9);
