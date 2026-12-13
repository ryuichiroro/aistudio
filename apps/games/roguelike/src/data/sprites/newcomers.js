// 種類の少ない景色に足した 8 種の絵（GD 146 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER_SPRITES = Object.freeze({
  kokedaruma: mirrored({ g: "#6fa848", G: "#48782e", s: "#a09888", S: "#6c6458", w: "#f0e8d4" }, { g: "#d87848", G: "#9a4628", s: "#8890b0", S: "#585c80" }, `
    ........
    ....kkkk
    ..kkgggg
    .kggGggg
    .kgggggG
    kgGkkkkk
    kgkwwwww
    kskwkwww
    kskwkwwk
    kskkwwww
    kssSkkkk
    ksssssSs
    kSssssss
    .kSSssss
    ..kkSSSS
    ....kkkk
  `, 12),
  utakata: mirrored({ b: "#78c8f0", B: "#3c88c8", w: "#f4fcff", p: "#f0a0c8" }, { b: "#c8a0f0", B: "#8058c0", p: "#ffd070" }, `
    ...kk...
    ..kbbkkk
    ..kbkbbb
    ...kbwbb
    ..kbwbbb
    .kbwbbbb
    .kbbbkbb
    kbbbbkbb
    kbbbbbbb
    kbppbbkk
    kBbbbbbb
    kBbbbbbb
    .kBBbbbb
    ..kkBBbb
    .kb.kkkk
    ..k.....
  `, 11),
  tochirisu: mirrored({ t: "#c87838", T: "#8a4a20", r: "#d89050", R: "#98582c", w: "#f8e8c8", y: "#b8742c", a: "#6a3c1c" }, { t: "#8898a8", T: "#546070", r: "#a8b4c0", R: "#687484", y: "#e0b040" }, `
    .kk.....
    ktTk.k..
    ktTTkrk.
    kttTkrrk
    ktttkrrr
    .kttkrrr
    .ktkrkrr
    ..kkrrrr
    ...krwwk
    ...kkwww
    ..krrkaa
    ..krrkyy
    .krrrwky
    .krrwwwk
    .kRRwwww
    ..kkkkkk
  `, 13),
  kiraragumo: mirrored({ c: "#90f0f0", C: "#48a8c8", p: "#6a5aa8", r: "#ff5878", w: "#f4ffff" }, { c: "#ffc0e8", C: "#d070a8", p: "#3c6a58", r: "#ffe060" }, `
    .....k..
    .k..kckk
    kpk.kcck
    .kpkkccw
    k.kkcckc
    pk.kccCc
    kpkkcCCC
    .kpkpppp
    ..kkprpp
    .kpkpppr
    kpkkpppp
    pk.kkppp
    k.kpkkwk
    .kpk.kkk
    .kk.....
    ........
  `, 6),
  horimaga: mirrored({ y: "#f0c040", l: "#fffbd0", p: "#9a4a78", P: "#682c50", o: "#e8dcc0", s: "#b8c4d0", h: "#8a5a30", w: "#fff4e0" }, { y: "#50b0e0", p: "#5a8a58", P: "#345a38", s: "#e8c878" }, `
    ......kk
    .kk.kkyy
    kok.kyyl
    kookkyyl
    .kkkyyyy
    ...kkkkk
    kk.kpppp
    ksskpwkp
    .kskpppp
    .khkkpkk
    ..khkppp
    ..kkhkPP
    ...kpPPP
    ...kPPPP
    ...kPPkk
    ...kkk..
  `, 12),
  kasanedake: mirrored({ c: "#e07840", s: "#f4e4c4", S: "#c0a880", w: "#fff8e0" }, { c: "#5890d8", S: "#98a8c0", s: "#e8f0f8" }, `
    .....kkk
    ...kkccc
    ..kccwcc
    ..kkkkkk
    ....ksss
    ..kkkkkk
    .kccccwc
    kcwccccc
    kkkkkkkk
    ...kssss
    ...kskss
    ...ksssk
    ...kssss
    ..kkSsss
    ..kSSSSS
    ..kkkkkk
  `, 12),
  haigarasu: mirrored({ a: "#7a7880", A: "#4a484e", e: "#ff7030", y: "#ffc850", r: "#ff4030" }, { a: "#e8e0d8", A: "#a89890", e: "#50a0ff", y: "#ffd890" }, `
    .....kkk
    ....kaaa
    k...kaaa
    kk..kraa
    kakkkaak
    kAakkayy
    kAaakkyy
    kAaaakky
    keAaakaa
    .keAakaa
    .kkeAkaA
    ..kkekaA
    ....kkAA
    .....kkA
    ....ky.k
    ....kkk.
  `, 10),
  tokimori: mirrored({ g: "#d0a040", G: "#8a6424", w: "#d8f0f4", y: "#f0d080" }, { g: "#a0a8b8", G: "#606878", y: "#e87898" }, `
    ..kkkkkk
    ..kggggg
    ..kkkkkk
    ..gkwwww
    ..gkyyyy
    ..gkykyy
    ..gkkyyy
    ..g.kkwy
    ..g.kkwy
    ..gkkwwy
    ..gkwwwy
    ..gkwyyy
    ..kkkkkk
    ..kggggg
    ..kkkGkk
    ...kGk..
  `, 10),
});
