// 惑わす者たち 5 種の絵（GD 83 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const ENCHANTER_SPRITES = Object.freeze({
  yomiuta: mirrored({ b: "#3a4a7a", B: "#1e2850", s: "#c8d0f0", p: "#8a6ad0", w: "#f8f8ff", o: "#12142a" }, { b: "#7a3a5a", B: "#44182e", p: "#e0a040", s: "#ffe0d8" }, `
    ......k.
    .....kpk
    ...kkppk
    ..kbbbbb
    .kbbbbbb
    kbbbbbbb
    kbbwkbbb
    kbbkkbbb
    kbbbbbbk
    .kbbbbbb
    kpkowowo
    kppkbsss
    kpkbbsss
    .kkBbbss
    ...kBBbb
    ....kkkk
  `, 9),
  kurobara: mirrored({ r: "#4a2a4e", R: "#2a1630", x: "#a02848", w: "#f0e8e0", g: "#3a7048", y: "#e8c060" }, { r: "#e8e0f0", R: "#a898c0", x: "#4a70d0", g: "#50607a" }, `
    ....kkkk
    ..kkrRrr
    .krRrrxx
    krrrxxRR
    kRrxRrxx
    krRrxxrr
    .krrRRrr
    ..kkwwww
    ..kykkyw
    ...kwwww
    ....kkwx
    ...kggkr
    ..kgkrrr
    ...kkRrr
    ..kRrRrr
    .kkkkkkk
  `, 12),
  yoiageha: mirrored({ p: "#6a3aa0", P: "#3a1e68", y: "#ffd060", b: "#2a2038", w: "#fff4d0" }, { p: "#b03058", P: "#681830", y: "#a0f0ff" }, `
    .....k..
    kk....k.
    kPkk.kkb
    kPppkkbw
    kPpyPkbb
    kPpyypkb
    kPppypkb
    .kPpppkb
    ..kkkPkb
    ..kpppkb
    .kpyypkb
    .kPypPkb
    .kPPPk.k
    ..kkk...
    ........
    ........
  `, 8, { 2: "kkk...k.", 3: "kPPkkkkb", 4: "kPpyPkbw" }),
  gekkouko: mirrored({ w: "#e8ecff", W: "#a0a8d8", y: "#ffe070", b: "#70b0ff", r: "#d04060" }, { w: "#4a4470", W: "#2a2648", y: "#ff80a0", b: "#ffb050" }, `
    .b......
    kwk..b..
    kwWkkwk.
    .kwWkwWk
    kkkWkkww
    wwkkwwww
    kwWkwwww
    .kkkwyyw
    b.kkwwky
    kwkkwwww
    .kwWkwww
    ..kkkkww
    ...kwwWw
    ..kwwWww
    ..kwwkww
    ..kkkkkk
  `, 13),
  madowashi: mirrored({ m: "#54386e", M: "#301c48", r: "#c03048", w: "#f4f0e8", y: "#ffd050", s: "#d8b8c8" }, { m: "#205060", M: "#123440", r: "#e0a030", s: "#b8d8c8" }, `
    ...kkkkk
    ...kmmmm
    ...kmmmm
    ..krrrrr
    .kkkkkkk
    ...kssss
    ..kwwwww
    ..kwyyww
    ...kwwws
    ...kssss
    ..kkkssr
    .krMkkwr
    krMMkmmw
    krMkmmmm
    krMkmkmm
    .kkkkkkk
  `, 12),
});
