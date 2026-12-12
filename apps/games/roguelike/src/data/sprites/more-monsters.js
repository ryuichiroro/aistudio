// 雑魚の絵（4 回目の追加。GD 75 章）: 獣・虫・鳥・石・植物。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const MORE_MONSTER_SPRITES = Object.freeze({
  harikoro: mirrored({ b: "#b08050", B: "#6a4426", c: "#f4dcb0", n: "#e06a6a" }, { b: "#80a0d0", B: "#3c5488", c: "#f0f4ff" }, `
    ........
    ...k..k.
    ..kBkkBk
    .kBbBbBb
    kBbBbBbB
    .kbBbBbb
    kBbbcccc
    kbBccccc
    kBbckkcc
    kbBckkcc
    kBbccccc
    .kBbcccn
    .kbBcccc
    ..kkbccc
    ...kcckk
    ...kkk..
  `, 10),
  iwaguma: mirrored({ g: "#9aa0a8", G: "#5e646e", b: "#8a5c38", c: "#d8b080", w: "#ffffff" }, { g: "#d0a0e8", G: "#8458a0", b: "#5a5e70", c: "#c0c8d8" }, `
    .kkk....
    kggGkkkk
    kgbbbbbb
    .kbbbbbb
    .kbbbbbb
    .kbkkbbb
    .kbkwbbb
    .kbbbbcc
    ..kbbckk
    ..kbbccc
    .kGgbbbb
    kGggbbbb
    kggbbccc
    kbbbbccc
    kbbbkbbb
    .kkkkkkk
  `, 11),
  yorugitsune: mirrored({ p: "#5a4a90", P: "#e08ab0", y: "#ffe070", w: "#e8e0ff" }, { p: "#f0f0ff", P: "#80b0ff", y: "#ff5070", w: "#b8c8f0" }, `
    .k......
    kPk.....
    kPpk....
    kPppkkkk
    kppppppp
    kppppppp
    kppyyppp
    kppykppp
    .kppwwww
    ..kpwwkk
    ...kpwww
    ..kppppp
    .kpppwww
    .kpppwww
    .kppkppp
    ..kkkkkk
  `, 5),
  mureari: mirrored({ r: "#b04a2a", R: "#6e2a18", w: "#ffffff" }, { r: "#e0b030", R: "#906010" }, `
    ..k.....
    ...k....
    ....k...
    ...kkkkk
    ..krrrrr
    .krwkrrr
    .krkkrrr
    .krrrrrr
    ..krrrkk
    ...kkkkk
    .k.krrrr
    k.kkrRRR
    ..krRRRR
    .k.kRRRR
    k...kkkk
    ........
  `, 12),
  kamagiri: mirrored({ g: "#78c850", G: "#b8e890", r: "#e03a50" }, { g: "#e080b0", G: "#ffd0e0", r: "#40d0c0" }, `
    ...k....
    ....k...
    ..kkkkkk
    .kgrrggg
    .kgrrggg
    ..kggggg
    .k.kgggg
    kGk.kkgg
    kGgk.kgg
    kGkgkkgg
    .kkggkgG
    ...kkkgG
    ....kgGG
    ...kgkGG
    ..kgkkkk
    ..kk....
  `, 12),
  dokuga: mirrored({ P: "#6a3a90", p: "#a868c8", y: "#ffe060", b: "#d8c8b0", B: "#9a8068", w: "#ffffff" }, { P: "#1e6a70", p: "#50b8b0", y: "#ff8090" }, `
    .....k..
    .kkk..k.
    kPPPkkkb
    kPpppkbb
    kPpyypkb
    kPpykpkw
    kPpyypkb
    .kPpppkb
    ..kPPPkB
    ..kkkkkb
    .kPpppkB
    .kPpypkb
    .kPPppkB
    ..kkkPkb
    .....kkk
    ........
  `, 7, { 3: ".kPppkbb", 4: ".kPyypkb", 5: ".kPykpkw", 6: ".kPyypkb" }),
  kawasen: mirrored({ t: "#30b0d0", T: "#1a6a98", o: "#ff9a40", w: "#ffffff", Y: "#3a3a4a", y: "#f07040" }, { t: "#b070e0", T: "#6a3a98", o: "#ffe070" }, `
    .....kk.
    ....kttk
    ...ktttt
    ..kttttt
    ..kwkttt
    ..kkkttk
    ..kttttY
    .kkTtttY
    kTTkoooY
    kTtTkooo
    kTtTkooo
    .kTTkooo
    ..kkkooo
    ....kkoo
    .....kkk
    ....yy..
  `, 10),
  hashibuto: mirrored({ b: "#3a4264", B: "#222840", w: "#ffffff", y: "#c0c8d8", Y: "#7a8298" }, { b: "#e8e8f0", B: "#a8a8c0", w: "#ff4060", y: "#ffc040", Y: "#b07818" }, `
    ........
    .....kkk
    ...kkbbb
    ..kbbbbb
    ..kbwkbb
    ..kbkkby
    ...kbbyy
    ..kkbbyY
    .kbbbbbY
    kbBbbbbb
    kbBBbbBb
    kbBBbBbB
    .kbBBbbb
    ..kkbbbb
    ....kkkk
    ....yy..
  `, 11),
  homurabane: mirrored({ f: "#ff8a20", F: "#ffe060", r: "#d83a28", w: "#ffffff", y: "#ffd040" }, { f: "#4a90ff", F: "#c0f4ff", r: "#3a48c0" }, `
    ......fF
    kk...ffF
    kfk...fr
    kFfk.krr
    kfFfkrwk
    .kfFkrkk
    .kfFfkry
    ..kfFkry
    ...kfkrr
    ....krrF
    ....krFF
    ....krrF
    .....krr
    .....kff
    ....kf.f
    ...kf...
  `, 11, { 2: "........", 3: "k.....fr", 4: "kkkk.krr", 5: "kfFfkrwk" }),
  koroishi: mirrored({ s: "#9098a0", S: "#5c646e", g: "#78b050", w: "#ffffff" }, { s: "#d0a070", S: "#8a5c38", g: "#ff90a0" }, `
    ........
    ........
    ........
    ....kkkk
    ..kkgggg
    .kgggsss
    .kgsssss
    ksswksss
    ksskksss
    kSssssss
    kSssssss
    kSSsssss
    .kSSssss
    .kkSSSSS
    ...kkkkk
    ........
  `, 10),
  kooriiwa: mirrored({ i: "#e0f8ff", I: "#70a8d0", w: "#ffffff" }, { i: "#ffe0f0", I: "#c070b0" }, `
    ....k...
    ...kik.k
    ..kkiikI
    .kiikiII
    kiIIiiII
    kiIIIIII
    .kIwwkII
    .kIkwkII
    .kIIIIII
    kkIIIkkk
    kiIIIIkw
    kiIIIIII
    kiIkIIII
    kkkkIIkI
    .kiIIIkI
    .kkkkkkk
  `, 8),
  ishibane: mirrored({ s: "#a0a0b0", S: "#62627a", r: "#ff4a3a" }, { s: "#70a890", S: "#3a6654", r: "#ffe050" }, `
    ..k.....
    ..kk....
    ..kskkkk
    k..kssss
    kk.ksrrs
    kSkkssss
    kSSkkssk
    kSkSkkss
    kSkSksss
    kSSkssss
    kkSkssSS
    .kkkssSS
    ..ksssss
    ..kskkss
    .kssk.kk
    .kkk....
  `, 9),
  donkoro: mirrored({ b: "#9a6a3a", B: "#6a4422", o: "#e8b060", O: "#b87c34" }, { b: "#c05050", B: "#802a30", o: "#f0e0a0", O: "#c0a050" }, `
    ......bb
    ......bk
    ...kkkkk
    ..kBbBbB
    .kBbBbBb
    .kbBbBbB
    .kkkkkkk
    ..kooooo
    ..kookoo
    ..kookoo
    ..kooooo
    ..kOoook
    ...kOooo
    ....kOoo
    .....kkO
    .......k
  `, 10),
  sakebine: mirrored({ g: "#5aa848", G: "#2f7030", c: "#d8a878", D: "#5a1820" }, { g: "#e070a0", G: "#983a68", c: "#b0a0d8", D: "#2a1850" }, `
    ..gg..gg
    .gGGg.gG
    ..gGGggG
    ....gGGG
    ....kkkk
    ...kcccc
    ..kccccc
    ..kckkcc
    ..kckkcc
    ..kccccc
    ..kcccDD
    .kccccDD
    kckccccD
    kk.kcccc
    ...kcckk
    ...kkk..
  `, 9, { 12: ".kccccDD" }),
  sabotaro: mirrored({ g: "#58b060", G: "#2f7c44", p: "#ff80b0", o: "#c8683a" }, { g: "#50a8c0", G: "#28708c", p: "#ffe060", o: "#8a5ab0" }, `
    ......pp
    .....kpp
    ....kkkk
    ....kggg
    k...kgGg
    gk..kggg
    Ggk.kkkg
    kggkkkkg
    .kgggggg
    ..kkkggg
    ....kgkk
    ....kggg
    ....kgGg
    ....kggg
    ...kkkkk
    ..kooooo
  `, 11),
});
