// 新顔 20 種の絵の前半 10 種（GD 173 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER3_SPRITES = Object.freeze({
  marumogu: mirrored({ b: "#8a6a58", B: "#5c4238", p: "#f0909c", w: "#f0dcc0", s: "#e8d0a8" }, { b: "#e0b860", B: "#a07c30", p: "#70b8e0" }, `
    ........
    ....kkkk
    ..kkbbbb
    .kbbbbbb
    .kbbbbbb
    kbbkkbbb
    kbbkwbbb
    kbbbbbpp
    kbbbbbpp
    kBbbwwkw
    kkBwwwww
    kskkwwww
    ksskwwww
    kskkBBBB
    .kkBBkkk
    ..kkk...
  `, 4),
  hanedane: mirrored({ g: "#98d858", G: "#508830", w: "#f0fae0", W: "#a8cc90", s: "#d89850", S: "#8c5628", h: "#f4c888" }, { g: "#f0a0b8", G: "#b86080", w: "#fff0c8", W: "#e0c080", s: "#8c8cd0", S: "#5a5a98", h: "#bcbcf4" }, `
    .....kkk
    ....kggk
    .....kkG
    .kkk..kG
    kwwwkkkk
    kwwwwkhs
    kwwwkhss
    kWwwksss
    .kWwksks
    .kWWksks
    ..kkksss
    ....kssk
    ....kSss
    .....kSS
    ......kS
    .......k
  `, 11),
  watasuzume: mirrored({ w: "#fcf8f0", W: "#d0c8c0", y: "#f0a838", p: "#f8b0b0", c: "#b08860" }, { w: "#c8e4fc", W: "#90b4d8", c: "#5878a8", p: "#f8d0e8" }, `
    ........
    ...kk.kk
    ..kwwkww
    .kwwwwww
    kwwwwwww
    kwwwwwww
    kwwkwwww
    kwwkwwyy
    kwpwwwky
    kwwwwwww
    kcwwwwww
    kccwwwww
    .kcWwwww
    ..kkWWWW
    ....kkkk
    ....kyk.
  `, 4),
  awagani: mirrored({ r: "#e87058", R: "#a84038", b: "#a0e0f8", w: "#ffffff" }, { r: "#6088d8", R: "#385498", b: "#f8d0f0" }, `
    ..kk....
    .kbbk...
    .kbwk.kk
    ..kk.kbb
    .....kbw
    kkk.kkkk
    krrkkwkr
    krrkkkkr
    .krrrrrr
    ..krrrrr
    .krrrrrr
    .krrrkrr
    .kRrrrkk
    .kkRRRRR
    krkkkkkk
    kk.krk..
  `, 10, { 0: "........", 1: "..kk....", 2: ".kbbk...", 3: ".kbwk.kk", 4: "..kk.kbb" }),
  yoroimushi: mirrored({ a: "#7890a8", A: "#4c6078", p: "#a07048", P: "#6c4828", w: "#f8f0d8", e: "#ff5040" }, { a: "#c87858", A: "#8c4834", p: "#88a060", P: "#587038", e: "#58e0ff" }, `
    .......k
    ......kw
    k....kkw
    kk.kkkaa
    kakkaaaa
    .kaaaaaa
    kakkkkkk
    kaaaaaaa
    kAkkkkkk
    kAaaaaaa
    kkkkkkkk
    kpkkkkpp
    kppkekpp
    kkppppkk
    .kPkPPkP
    .kk.kk.k
  `, 5),
  kodamabi: mirrored({ g: "#88d058", G: "#4c8c38", t: "#c89868", T: "#8c6040", y: "#ffe070" }, { g: "#f8a048", G: "#c06028", t: "#d8d8d0", T: "#989890", y: "#90f0f8" }, `
    .....kk.
    ....kgk.
    ....kgGk
    .....kkk
    ...kkttt
    ..kttttt
    .kttTttt
    .kttkktt
    .kttkktt
    .ktttttt
    .ktTttkk
    ..kttttt
    ...kTttt
    .yykTttk
    ..ykkkTk
    ...y..kk
  `, 11, { 14: "y.ykTttk" }),
  tsurugiiwa: mirrored({ c: "#78d0ff", C: "#3878d0", w: "#f4fcff", s: "#70708c", S: "#44445c", e: "#ffe048" }, { c: "#ff90a8", C: "#c03860", w: "#fff0f4", s: "#8c8470", S: "#58503c", e: "#70ffd0" }, `
    ......kk
    .....kcw
    .....kcw
    k....kcw
    kk...kcw
    kck..kcc
    kcCk.kcc
    kcCCkkkk
    .kcCksss
    ..kkssSk
    k..ksske
    kk.ksskk
    kckkSsss
    .kkkSSss
    ...kkSSS
    .....kkk
  `, 13),
  tetsukiba: mirrored({ m: "#8c9cb4", M: "#4c5870", e: "#40f0ff", w: "#f4f8ff" }, { m: "#c8a050", M: "#7c5824", e: "#ff5070" }, `
    kk......
    kmk.....
    kmmk..kk
    kmMmkkmm
    kmMmmmmm
    .kmmmmmm
    .kmMmmmm
    .kkkmmmm
    .kmeekmm
    ..kmmmmM
    ..kkmmkk
    kk.kwkwk
    kmkkkwkw
    kmMkkkkk
    kMmkMMmk
    kkkkkkkk
  `, 5),
  kanterama: mirrored({ p: "#7c58a8", P: "#50347c", y: "#ffe878", o: "#ff9c38", w: "#fffbe0" }, { p: "#3c8870", P: "#245848", y: "#d8f8ff", o: "#58b8f8" }, `
    ...kkkkk
    ...k....
    ..kkkkkk
    .kkyyyyy
    kpkyoooo
    kkkykkoo
    ..kykkoo
    ..kyooww
    ..kyokww
    ..kkkkkk
    .kppkkkk
    kpkkpppp
    kk.kpppp
    ..kkpPPP
    ..kpPkkP
    ..kk...k
  `, 12),
  homurayuri: mirrored({ r: "#e83c40", R: "#942038", o: "#ff9830", y: "#ffe868", w: "#fffbe8", g: "#4c9058", G: "#2c5c40" }, { r: "#5870f0", R: "#303c98", o: "#60c8f8", y: "#d8fcff", g: "#88688c", G: "#58405c" }, `
    k......k
    kk..k..k
    krk.kkkk
    krrkkrkr
    korrkrrr
    .korrkrr
    .kkorrro
    kk.korro
    krkkkoyy
    kRrrkkyw
    .kRRrrkk
    ..kkRRrr
    k..kkkkk
    gk..kkGg
    kggkkkgg
    .kkGkkGg
  `, 6),
});
