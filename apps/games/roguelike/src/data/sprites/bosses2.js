// P51 の中ボス 4 体の絵（GD 167 章）: 太鼓腹のタヌキ・鎌を持つかかし・怒りと笑いの面・からくりの奇術師。中ボスは色違いにならない。
import { mirrored, posed } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const BOSS_SPRITES2 = Object.freeze({
  haratsuzumi: mirrored({ b: "#a87848", B: "#5c3c28", c: "#f4e0b8", C: "#d0ac78", l: "#68b848", w: "#ffffff", r: "#d85848" }, {}, `
    .kk.....
    kbbk...k
    kbBkkkkl
    kbbbbbkl
    .kbbbbbk
    .kbBBBbb
    kbBBwkBb
    kbBBkkBc
    .kbBBBcc
    .kkbbcck
    kbbkkccr
    kBbkcccc
    kBbkccCC
    .kkccccC
    .kBkcccc
    ..kkkkkk
  `, 12),
  kakashigama: posed({ h: "#c4803c", H: "#7c4a22", s: "#f0d088", o: "#9a6430", r: "#e04a3c", t: "#4a9ca4", T: "#2c5c70", w: "#eef4fa", W: "#9cb0c4", e: "#ff3a2a" }, {}, `
    ....kkkkk.kkkk..
    ...khhhhhkwwwwk.
    ...khhhhhkWkkwwk
    .kkkrrrrrkkkkkwk
    khhhhhhhhhhhkkwk
    .kkkkkkkkkkkkokk
    ..ksskskskkkkok.
    ..ksesssekkkkok.
    ..kskkkkkskkkok.
    ...kssssskkttok.
    .kkkrrrrrkttkok.
    kttttrrrttttkok.
    kssktttttttkkok.
    .kk.kTTTTTk.kk..
    ....kTkTkTk.....
    .....k.k.k......
  `, { 7: "..ksesssekkkkok.", 13: ".kk.kTTTTTkkkk..", 14: ".....kTkTkk....." }),
  omotegae: mirrored({ r: "#e05848", R: "#942c34", w: "#fff6e0", p: "#685888", P: "#3c3058", y: "#ffd860", g: "#68c070", G: "#2c7048" }, {}, `
    .k............k.
    krk..kkkkkk..kgk
    krrkkrrrgggkkggk
    .krrrrrrggggggk.
    .kRRrrrrggggGGk.
    krwkRRrrgggwwkgk
    krwwkRrrggwkkwgk
    krrrrrrrgggggggk
    krrRRrrRGggGGggk
    kRkkkkkkkggggkGk
    kRkwkwkkkkwwkkGk
    .kRRRRRRGGGGGGk.
    .kkkkkkkkkkkkkk.
    .kpppPppppPpppk.
    kpPkpPpkkpPpkPpk
    .kk.kk.kk.kk.kk.
  `, 13),
  irekawari: mirrored({ n: "#38304c", N: "#5c5078", r: "#d84860", g: "#e8b848", G: "#987028", w: "#fff8e8", c: "#58d8e0", m: "#a8b0c0", M: "#687088" }, {}, `
    ...kkkkk
    ...knNNN
    ...knnNN
    ...krrrr
    .kkkkkkk
    knnnnnnn
    .kkkkkkk
    ..kwwwww
    ..kwkkww
    ..kwckww
    ..kwwwwkkwwwwk..
    .kkkkkkk
    kgknnnrr
    kGgknnng
    .kkknnnn
    ...kkMkk
  `, 11),
});
