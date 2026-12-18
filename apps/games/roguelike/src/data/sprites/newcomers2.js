// 固有の戦い方を持つ 6 種の絵（GD 164 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER2_SPRITES = Object.freeze({
  nebarimai: mirrored({ a: "#f088b8", b: "#68c8e8", c: "#a8e078", d: "#f8d870", s: "#e8d0b0", S: "#b89878", w: "#fffaf0" }, { a: "#6878e0", b: "#c078e0", c: "#58d0b8", d: "#e8f0ff", s: "#c8d8a8", S: "#88a068" }, `
    .....kkk
    ...kkaaa
    ..kaaakk
    ..kakkbb
    .kakbbbb
    .kakbbkk
    .kakbkcc
    .kakbkcd
    .kakbbkk
    ..kakbbb
    kkkkakkk
    kwkskkss
    kkkSssss
    ..kSssks
    .kSsssss
    .kkkkkkk
  `, 8),
  kabaigame: mirrored({ g: "#4a9878", G: "#2c6450", y: "#e8c860", s: "#b8d890", S: "#7ca860", w: "#ffffff" }, { g: "#a86048", G: "#6c3428", y: "#f0e8d0", s: "#e0c898", S: "#a88c60" }, `
    ....kkkk
    ..kkyyyy
    .kyygggy
    .kygGggy
    kyggGggy
    kygGGGyy
    kyyyyyyG
    kygGGGyy
    kyggGggy
    .kygGggy
    .kyygggy
    kkkyyyyy
    kskkkkkk
    ksSkssws
    .kkksssk
    ...kkkkk
  `, 4),
  tsuppashiri: mirrored({ b: "#a06838", B: "#6c4020", r: "#a8a8b0", R: "#70707c", w: "#fff4d8", n: "#e09888", e: "#ffe060" }, { b: "#58687c", B: "#344050", r: "#d8b070", R: "#987440", n: "#c8a0c0" }, `
    .kk..kkk
    kbbkkrrr
    kBbkrrrr
    .kkrrrRr
    ..krrRrr
    ..kRrrrr
    .kbkRRRR
    .kbbkkkk
    kbbekbbb
    kbbkkbbb
    kwkbbknn
    kwwkknkn
    .kwwknnn
    ..kkBkkk
    ..kBBkBB
    ..kkkkkk
  `, 9),
  harikaeshi: mirrored({ n: "#f0d8a0", N: "#b88c48", p: "#c04858", P: "#782838", y: "#ffd040", w: "#ffffff" }, { n: "#c8e8f8", N: "#6c98b8", p: "#4c8850", P: "#2c5434", y: "#f080a0" }, `
    k...k..k
    nk.knkkn
    knkknkkn
    .knknnkn
    k.kNnnkn
    nkkkNnNn
    knnkkNNN
    .kkNNkkk
    kkkkkppp
    knnNkppp
    .kkkppyp
    ..kkpyyp
    .kPkpppp
    kPkkPPPP
    kk.kPkkk
    ..kk....
  `, 12),
  hazebozu: mirrored({ r: "#e05030", R: "#98282c", o: "#ff9838", y: "#ffe868", f: "#b09878", w: "#fffbe8" }, { r: "#4868d8", R: "#28388c", o: "#58b8f8", y: "#e0fbff", f: "#c8b0d8" }, `
    ......ky
    .....kyo
    ......ko
    ......kf
    .kk..kkf
    krk.krrr
    krkkrrrr
    .krrrrrr
    .krwwrrr
    krrwkrrr
    krrrrrrr
    krryykyk
    kRrrkyky
    .kRRrrrr
    ..kkRRRR
    ..kk.kkk
  `, 10, { 0: "........", 1: ".....kko", 2: "......ky" }),
  toomegane: mirrored({ m: "#8898a8", M: "#506070", g: "#d8a840", G: "#906820", l: "#78e8f8", w: "#f4ffff" }, { m: "#b87858", M: "#74402c", g: "#a8c8b0", G: "#5c8068", l: "#ff90a0" }, `
    ...kkkkk
    ..kggggg
    .kgGkkkk
    .kgkllll
    .kgkllww
    .kgkllwl
    .kgkllll
    .kgGkkkk
    ..kggggg
    ...kkkkk
    ....kmmm
    ...kmMkk
    ..kmkkkm
    .kmk.kkm
    kMk..kMM
    kk...kkk
  `, 10),
});
