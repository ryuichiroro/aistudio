// 第2弾の 16×16。暗い地の輪郭は面の明暗と、それぞれの目・牙・糸などで拾う。
import { mirrored, posed } from "./mirror.js";

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const HORROR_SPRITES = Object.freeze({
  /** 体の半分が、歯の並ぶ裂けた口の悪魔 */
  kuchisake: mirrored({ d: "#4a2844", m: "#84496a", a: "#f6758f", l: "#ffe5c8", v: "#4d142d", e: "#ffcf74" }, { d: "#2a3860", m: "#5072a0", a: "#78b9e9", l: "#f0f8ed", v: "#30264e" }, `
    ..kk....
    .kmk....
    .kmmk.kk
    .kmmmkmm
    kmmmmmmm
    kmekmmmm
    kmeeekmm
    kaaaaaaa
    kalvlvlv
    kavvvvvv
    kavvvvvv
    kalvlvlv
    .kaaaaaa
    ..kkdddd
    ...kmmkk
    ...kkkk.
  `, 10),
  /** 大きな瞳のまわりに小さな瞳が寄り集まった霊 */
  medamadarake: mirrored({ d: "#3a3450", m: "#6d6288", l: "#f0f4dc", p: "#1d1927", e: "#c8e86a" }, { d: "#4e3355", m: "#96649a", l: "#fff0e0", e: "#fbb45e" }, `
    ....kkkk
    ..kkmmmm
    .kmmmmll
    .klllmlp
    kmlplmll
    kmlllmmm
    kmmmkkkk
    klmkleee
    kpkllekk
    kpkllekk
    klmkleee
    kmmmkkkk
    kmlllmmm
    .klpldll
    ..kkkdlp
    ....kkkk
  `, 5, { 8: "klmkllll" }),
  /** 顔も体もない長い黒髪の束。すき間で光がひとつだけ見える */
  kaminagashi: posed({ d: "#2f3350", m: "#4f5a80", a: "#7f92c0", l: "#c4e0f0", e: "#ffdf9e" }, { d: "#482c50", m: "#764f82", a: "#b478ac", l: "#f6c1e4", e: "#ffedcd" }, `
    .....kkkkkk.....
    ...kkmmmmmmkk...
    ..kmmaallaammk..
    .kmaalmmmmlaadk.
    .kmammdmmdmmadk.
    kmmmdkdmmdkdmmdk
    kmmdkkkddkkkkmdk
    kmmdkekkkkkkkmdk
    kmmdkkkdkkkkdmdk
    kmmdkdmdmdkkdmdk
    kmdmkdmdmdkdmmdk
    kmdkmkmdkmdkkmdk
    kadkmdkmdkmdkkak
    kak.kadkmdkadkkk
    .k..kakkadkkak..
    .....k..kk..k...
  `, { 7: "kmmdkkekkkkkkmdk", 12: "kmdkmdkmdkmdkkmk", 13: ".kakkmdkmdkkadkk", 14: "..k..kakkadk.k..", 15: "......k..kk....." }),
  /** 肋骨の檻に小さな光を抱えた岩 */
  honekago: mirrored({ d: "#2c2836", m: "#6e6678", b: "#c5ab8e", l: "#f4e2c0", e: "#a8ffee", a: "#3fae9c" }, { d: "#34284a", m: "#7c607e", b: "#bb9bc5", l: "#f8e0f6", e: "#ffe596", a: "#c98a4a" }, `
    ......kk
    ..kkkkll
    .kllllbb
    kllbbbbb
    klkdddaa
    kllbbkee
    kbkdaeee
    kllbbkee
    kbkdddaa
    kllbbbkk
    kbkkkkdd
    .kllbbbb
    ..kkbmmm
    ..kmmkkk
    ..kmmk..
    ..kkkk..
  `, 11, { 7: "kbkddaee", 9: "kbkddaaa" }),
  /** 糸でつり下がる、巻き取られた蜘蛛の巣の玉 */
  kumonosudama: mirrored({ m: "#7886a8", a: "#bcc8e0", l: "#f2f6f4", e: "#ff8a50" }, { m: "#96708a", a: "#dcb3d0", l: "#ffebf2", e: "#4fd0c4" }, `
    .......l
    .......l
    ....kkkk
    ..kkmllm
    .klmlllm
    .kllmmmm
    klllmllm
    klmkkklm
    kmmkeekm
    kamkkkam
    kaammaam
    .kammmmm
    .kmaaaam
    ..kkaaam
    ....kkkk
    ........
  `, 15, { 0: ".......l" }),
  /** 胸まで縦に割れた嘴を開く夜鳥 */
  yorunokuchi: mirrored({ d: "#343a5c", m: "#56628a", a: "#8c9cc4", b: "#e0a070", l: "#fff0c8", e: "#ff7a9c", v: "#6e2440" }, { d: "#55304e", m: "#85597a", a: "#c088ac", b: "#7fa4d0", l: "#e4fbff", e: "#ffd070", v: "#3a2c64" }, `
    ...kk...
    ...kmkkk
    ..kmmmmm
    ..kmeekm
    ..kmmekb
    .kmmkkbl
    kammkblv
    kamkbbvv
    kamkblvv
    kadkbbvv
    kadkblvv
    kadmkbvv
    kaddkblv
    .kkddkbb
    ...kkbkk
    ....kkk.
  `, 11),
  /** 泥沼から伸びた大きな手。手のひらに目がひとつ */
  doronuma: posed({ d: "#3a4c46", m: "#66786a", a: "#92b896", l: "#d8e4b0", e: "#ffbe5c" }, { d: "#40405e", m: "#70709a", a: "#9cb0cc", l: "#e4f0ff", e: "#ff9cd4" }, `
    ....kkkkkk......
    .kk.kamkamkkk...
    kamkkamkamkamk..
    kamkkamkamkamk..
    kammkamkamkamk..
    .kammmmmmmmmdkkk
    .kammmmmmmmmkamk
    ..kammmkkkmmmmdk
    ..kammkeekkmmdk.
    ...kmmmkkkmmdk..
    ...kammmmmddk...
    .kkkammmmmddkkk.
    kaallmmmmmddaaak
    kmmmalllaaammmdk
    .kddmmmmmmmdddk.
    ..kkkkkkkkkkkk..
  `, { 0: "................", 1: "....kkkkkkkkk...", 2: ".kkkkamkamkamk..", 8: "..kammkkeekmmdk.", 12: "kaaalmmmmmdlaaak" }),
  /** 幹の裂け目が牙の口になった枯れ木 */
  karekiba: mirrored({ d: "#4a3a3c", m: "#7a6050", a: "#b09070", l: "#f4e8c0", e: "#ff9a58" }, { d: "#364458", m: "#587892", a: "#8fb0c4", l: "#e4fff8", e: "#6af0d8" }, `
    .k....k.
    kak..kak
    kamk.kmk
    .kamkkmk
    kkkmmkmk
    kakkmmmm
    .kammmmm
    ..kaeemm
    ..kamkem
    ..kmkkkk
    ..kmklkl
    ..kmkkkk
    ..kdklkk
    .kkdmddd
    kammkkdk
    kkkkk.kk
  `, 5),
  /** 釘を打たれて動く古い人形。片目はボタン */
  nejikugi: posed({ d: "#4c4058", m: "#7c6a84", a: "#b49cac", l: "#e6e8d8", e: "#ff6a50" }, { d: "#2f5060", m: "#4f8490", a: "#8cc4bc", l: "#f0ffdc", e: "#ffb040" }, `
    .....kkkkkk.....
    .l..kaaaaamk..l.
    ..mkaaaaaamdkm..
    ...kakkaeeamdk..
    ...kakkaeeamdk..
    ...kaaaaaammdk..
    ...kmklklkmddk..
    ....kkkkkkkkk...
    ..kkkmaaamdkkk..
    llakammmmddkakll
    ..kkkmammddkkk..
    ....kmmmmddk....
    ....kddkkddk....
    ....kamkkamk....
    ...kkmmkkmmkk...
    ...kkkk..kkkk...
  `, { 1: "....kaaaaamk....", 2: ".lmkaaaaaamdkml.", 6: "...kmlklklmddk..", 8: "llakkmaaamdkkall", 9: "..kkammmmddkkk..", 10: "...kkmammddkk..." }),
  /** 影だまりから身を低く起こした獣の影 */
  kemonokage: posed({ d: "#33304e", m: "#544a72", a: "#8a76a8", l: "#dccbe8", e: "#a4f5d5" }, { d: "#2a4056", m: "#42708a", a: "#6fb0c4", l: "#c8f4f0", e: "#ffd68e" }, `
    ................
    ................
    ................
    ..k...k.........
    .kak.kak........
    .kamkmak.....kk.
    kammmmmak...kak.
    kmmmmmmmak..kak.
    kmeemeemdkkkamk.
    kmmmmmmmdaaaamk.
    .kmlklkddmmmmdk.
    ..kkkkddmmmmmdk.
    ..kammdkkmmkmdk.
    .kammk..kamkkmmk
    kddkkkkkkddkkddk
    .kkkkkkkkkkkkkk.
  `, { 5: ".kamkmak....kk..", 6: "kammmmmak..kak..", 7: "kmmmmmmmak.kak..", 10: ".kmklklddmmmmdk." }),
});
