// サポート向けの 5 種の絵（GD 157 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const SUPPORT_SPRITES = Object.freeze({
  hotarubina: mirrored({ y: "#f0d060", Y: "#c89830", w: "#ffffff", o: "#f08838" }, { y: "#a8e0f8", Y: "#5898c8", o: "#f070a0" }, `
    ........
    ........
    .....kkk
    ....kyyy
    ...kyyyy
    ...kywky
    ...kyyyy
    ...kyyoo
    ..kyyyyy
    .kyYyyyy
    .kyYyyyy
    .kyYYyyy
    ..kYYYyy
    ...kkkkk
    ....ko.k
    ....kk..
  `, 9),
  // 葉の形の羽で、体より高い大きな露を支える小虫。
  tsuyuhami: mirrored({ g: "#78c050", G: "#467a2c", l: "#b4e878", b: "#70c8f0", B: "#3a8cc8", w: "#f4fcff", e: "#1c2c24", p: "#f49aa0" },
    { g: "#d090e0", G: "#8a4a9a", l: "#f0c0f8", b: "#f0c860", B: "#c08830", e: "#30203c" }, `
    .......kk.......
    ......kbbk......
    .....kwbbBk.....
    ....kwwbbbBk....
    ....kwbbbbBk....
    .kk.kbbbbBBk.kk.
    klgkkbBB
    kglgggkk
    .kGglggg
    ..kggggg
    .kggwegg
    .kggeegg
    .kgpgggk
    ..kGgggg
    ..kkGGGG
    ..k.kkkk
  `, 9),
  komoridake: mirrored({ c: "#5878c8", C: "#344c8c", l: "#9cb8f0", w: "#f0f6ff", s: "#f0e4c8", S: "#b8a880", m: "#7a5a48" }, { c: "#d86848", C: "#8c3424", l: "#f8a888", w: "#fff0c0" }, `
    .......k
    ....kkkl
    ..kklllc
    .kllcccc
    kllccwwc
    klcccwwc
    kccccccc
    kCcCccCc
    kCkCkkCk
    .k.kksss
    ....ksks
    ....ksks
    ....ksss
    ....kSss
    .kkkmSSs
    kmmkkkmk
  `, 13),
  suzunari: mirrored({ g: "#e0b848", G: "#946c20", w: "#fff8e0" }, { g: "#b8c8d8", G: "#6a7c90", w: "#e0fff0" }, `
    .......k
    ......kG
    .....kkk
    ....kggg
    ...kgggg
    ...kgwgg
    ..kggggg
    ..kgwkgg
    ..kggggg
    .kgggGgg
    .kggGGgg
    kggggggg
    kGGGGGGG
    .kkkkkkk
    ......kG
    .......k
  `, 10),
  kasumimori: mirrored({ m: "#c8b8e8", M: "#8a78b8", w: "#ffffff" }, { m: "#a8e8d0", M: "#58a890" }, `
    ........
    ....kkkk
    ...kmmmm
    ..kmmmmm
    ..kmwkmm
    ..kmwkmm
    ..kmmmmm
    .kmmmMmm
    .kmmmmmm
    kmmmMmmm
    kmMmmmmm
    .kmmmmMm
    ..kMmmmm
    ..kmkMmk
    ...k..km
    ........
  `, 9),
});
