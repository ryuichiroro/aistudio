// カゼキリの絵（16×16、待機 2 コマ）。刃のような両翼を掲げた、正面向きの青い鳥。
import { mirrored } from "./mirror.js";

export const KAZEKIRI_SPRITE = mirrored({ n: "#26457c", b: "#3f6fb0", B: "#7fb0e8", l: "#bfe0ff", w: "#f4f8ff", y: "#ffb020", r: "#d6334a" },
    { n: "#74303a", b: "#b0503f", B: "#e8a07f", l: "#ffd6b8", y: "#7fe0b0" }, `
    k.......
    kk.....k
    kwk...kB
    kwBk.kbB
    klwBkbbB
    .klBkbbb
    .klBkkbb
    .knlbwkb
    ..klbbby
    ..knbbwy
    ...knwww
    ....kbww
    ....knbw
    .....kbb
    .....krk
    .....kk.
  `, 12);
