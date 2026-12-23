// ネイシの絵（16×16、待機 2 コマ）。根に抱かれて動く小石。
import { mirrored } from "./mirror.js";

export const NEISHI_SPRITE = mirrored({ w: "#d2d8dc", s: "#9aa1a8", S: "#6c737d", D: "#4a505a", e: "#fff2b0", r: "#8a5c36", R: "#5c3b22", l: "#b98350", g: "#5c9a48", G: "#9ed36a" },
    { w: "#f3d6e2", s: "#c9a0b4", S: "#94687f", D: "#684658", r: "#4f7a52", R: "#345038", l: "#7fae78", g: "#c08a3c", G: "#f2c766" }, `
    ......kk
    ......kG
    .....kkg
    ...kkwws
    ..kwwsss
    .kwsssss
    .klsssss
    klrskess
    krrskkss
    krRlssss
    kRSrlsSS
    .kSSrrll
    .kkDDrRr
    krrkkRrk
    kRkkrRk.
    .kk.kk..
  `, 5);
