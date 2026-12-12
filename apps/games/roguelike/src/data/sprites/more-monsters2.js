// 雑魚の絵（4 回目の追加。GD 75 章）: 水・霊・機械・悪魔。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const MORE_MONSTER_SPRITES2 = Object.freeze({
  hasamizu: mirrored({ r: "#e05a40", R: "#9a3226", w: "#ffffff" }, { r: "#4a90d8", R: "#285a98" }, `
    ........
    .kk.....
    krrk....
    kr.k....
    krkk.wk.
    .krk.kk.
    ..kk.k..
    ...kkkkk
    ..krrrrr
    .krrrrrr
    .krrRRRR
    .kRrrrkk
    ..kRRRRR
    .kkkkkkk
    .k.k.k..
    k..k....
  `, 9, { 4: "kr.k....", 5: "krkk.wk." }),
  fukureuo: mirrored({ b: "#5a90d0", c: "#f8f0d8", o: "#ffa0a0", w: "#ffffff" }, { b: "#e0a030", c: "#fff8e8", o: "#ff6060" }, `
    ......k.
    ..k..kkk
    ...kkbbb
    k.kbbbbb
    .kbbbbbb
    .kbwwkbb
    kkbwkkbb
    kbbbbbbb
    kbbbbboo
    kkccccco
    .kcccccc
    .kcccccc
    k.kccccc
    ..kkcccc
    .k..kkkk
    ......k.
  `, 4),
  yunoko: mirrored({ s: "#b8d8e8", w: "#ffffff", a: "#60c8d8", A: "#3090a8", p: "#ff9ab0" }, { s: "#e8d0c0", a: "#f0a070", A: "#b86840", p: "#ff6070" }, `
    ....s...
    ...s....
    ....s...
    ....kkkk
    ...kwwww
    ..kkwwww
    .kaaaaaa
    .kaaaaaa
    kaakaaaa
    kaakaaaa
    kapaaaak
    kaaaaaaa
    kAaaaaaa
    kAAaaaaa
    .kAAAAAA
    ..kkkkkk
  `, 12, { 1: "...s....", 2: "....s...", 3: "...s...." }),
  chouchinbo: mirrored({ B: "#7a4a2a", r: "#e8583a", R: "#a83424", w: "#ffffff", y: "#ffe070" }, { r: "#50a0e0", R: "#2c6098", y: "#d0ffe0" }, `
    .....kkk
    ....kBBB
    ....kkkk
    ...krrrr
    ..kRRRRR
    ..krrrrr
    .krwwkrr
    .krwkkrr
    .krrrrrr
    .kRRRRRR
    .krrryyy
    ..kryyyy
    ..kRkkkR
    ...krrrr
    ....kkkk
    ......BB
  `, 8),
  shironuno: mirrored({ w: "#f0f4ff", W: "#b0bcd8", p: "#ffb0c0" }, { w: "#403a58", W: "#28223c", p: "#e05080" }, `
    ........
    ....kkkk
    ...kwwww
    ..kwwwww
    ..kwwwww
    ..kwkkww
    .kwwkkww
    .kwwwwww
    kwwpwwwk
    kwwwwwwk
    .kkwwwww
    ..kWwwww
    ..kWWwww
    ..kWkWww
    ...k.kWk
    ......k.
  `, 9, { 8: ".kwwwwww", 9: "kwwpwwkk" }),
  furufumi: mirrored({ w: "#f4e8c8", l: "#a89878", r: "#c03040", B: "#6a3a5a" }, { w: "#d0e8e0", l: "#6a9890", r: "#4060d0", B: "#2a4a5a" }, `
    ........
    ........
    .kkkkkk.
    kwwwwwwk
    kwlllwwk
    kwwwwwwk
    kwlkkwwk
    kwwkkwwk
    kwwwwwwk
    kwlllwwr
    kwwwwwwr
    kwwwwkkr
    kBwwwwwk
    .kBBBBBk
    ..kkkkkk
    ........
  `, 5),
  tobigoma: mirrored({ i: "#a8b4c8", I: "#5e6a84", y: "#ffd050", r: "#ff4040" }, { i: "#d89a60", I: "#8a5830", y: "#70f0d0", r: "#4080ff" }, `
    kkkkkkkk
    .kiiiiii
    ..kkkkkk
    ......ki
    ...kkkkk
    ..kiiiii
    .kiyyyyy
    kiiiiiik
    kIIiiikr
    kkkIIIkr
    ..kIIIIk
    ...kIIII
    ....kIII
    .....kII
    ......kI
    .......k
  `, 11, { 0: "........", 1: "...kkkkk", 2: "....kiii", 3: ".....kkk" }),
  taruhou: mirrored({ i: "#8a94a8", D: "#20222c", b: "#a8703c", B: "#6a4420", y: "#ffd860" }, { i: "#d0a840", b: "#5a7aa0", B: "#34506e", y: "#ff7070" }, `
    ....kkkk
    ...kiiii
    ..kikkkk
    ..kikDDD
    ..kikDDD
    ..kikDDD
    ..kikkkk
    .kkkiiii
    kbkBkkkk
    kbkbbbbb
    kbkbyybb
    kbkBBBBB
    kbkbbbbb
    kkkkkkkk
    kiik....
    .kk.....
  `, 12),
  mutsuashi: mirrored({ i: "#7a88a8", I: "#465272", r: "#ff3a3a" }, { i: "#70b080", I: "#386848", r: "#ffd040" }, `
    ........
    .....kkk
    ...kkiii
    ..kiiiii
    ..kiIkkk
    ..kIkrrr
    ..kiIkkk
    .kkkiiii
    kI.kkIII
    k.kIkkkk
    .kI.kiii
    kI.kIkkk
    k..k.k..
    ..kI.kI.
    .kI..k..
    .k...k..
  `, 3),
  chibimaga: mirrored({ m: "#a05ac8", M: "#5a2a80", y: "#ffe860", w: "#ffffff" }, { m: "#50b878", M: "#286844", y: "#ff6080" }, `
    ..k.....
    ..kk....
    ..kykkkk
    ...kmmmm
    k.kmmmmm
    Mkkmyymm
    MMkmykmm
    kMkmmmmm
    .kkmwkwk
    ..kmmkkk
    ...kmmmm
    ...kmmmm
    ..kmkmmm
    ..kk.kmk
    ....kmk.
    ....kkk.
  `, 10),
  medamaga: mirrored({ M: "#6a2a58", m: "#b04a80", w: "#f8f0f0", r: "#e03a50" }, { M: "#2a4a6a", m: "#5090b0", r: "#50c0ff" }, `
    ........
    kk......
    kMk..kkk
    kMMkkwww
    kMMkwwww
    kMMkwwrr
    kMkkwrrr
    kMMkwrkk
    kMkkwrkk
    kMMkwrrr
    .kkkwwrr
    ...kkwww
    .....kkk
    ....kmkm
    ....k.k.
    ........
  `, 8, { 2: "........", 3: "....kkkk", 4: "kkk.kwww", 5: "kMMkwwww" }),
  tsunomaga: mirrored({ y: "#f0d8a0", r: "#d03a30", R: "#801c20", w: "#ffffff" }, { y: "#ffe060", r: "#4a58c0", R: "#28307c" }, `
    kk......
    kyk.....
    kyykkkkk
    .kyrrrrr
    ..krrrrr
    ..kryyrr
    ..krrkrr
    ..krrrrr
    ..kkrwkw
    .krrkkkk
    krRrrrrr
    krRkrrRR
    krrkrrrr
    .kkkrrrr
    ...krrkk
    ...kkkk.
  `, 12),
  yumekui: mirrored({ u: "#4a5ab0", p: "#f0b0d0", y: "#ffe880" }, { u: "#c06a98", p: "#fff0c0", y: "#90f0ff" }, `
    .kk.....
    kuuk....
    kupukkkk
    kupuuuuu
    .kuuuuyy
    .kuuuuuy
    .kukkuuu
    .kuukkuu
    .kuuuuuu
    ..kuuppp
    k..kkppp
    uk.kuuuu
    kukkuuuu
    .kkuuuuu
    ...kukuu
    ...kkkkk
  `, 12),
  oomaga: mirrored({ y: "#e0c080", D: "#3c3454", M: "#8a2038", r: "#ff4040" }, { y: "#e8f0ff", D: "#584020", M: "#b08020", r: "#60ffd0" }, `
    .k......
    kyk.....
    kyykkkkk
    .kkDDDDD
    ..kDDDDD
    ..kDrrDD
    ..kDDrDD
    ..kkDDDD
    .kMkkkkk
    kMMkDDyy
    kMkDDDyy
    kMkDkDDD
    kMkkkDDD
    kMMkDDkk
    kMMkDDk.
    .kkkkkk.
  `, 11),
});
