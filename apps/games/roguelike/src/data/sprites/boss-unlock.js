// 大ボス撃破で解放されるモンスター。通常サイズの 16×16 と待機 2 コマ。
import { mirrored, posed } from "./mirror.js";

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const BOSS_UNLOCK_SPRITES = Object.freeze({
  /** 夜色の狼。あごの先まで伸びる二本の剣の牙 */
  kenookami: posed({ d: "#343858", m: "#5f6690", a: "#81dfd9", l: "#e5faf6", e: "#ffba54" }, { d: "#5a2f50", m: "#a65c7c", a: "#ffbc81", l: "#fff2ca" }, `
    ....k...k.......
    ...kmk.kmk......
    ...kmmkmmk....k.
    ..kmmmmmmdk..kmk
    .kmmekmmmdk..kmk
    kmmmmmmmddk.kmdk
    kkmmmmmdddkkkmdk
    .kklkkldddmmmmk.
    ..klkklkmmmmmdk.
    ..klkklkmmmmddk.
    ..kakkakmmmdddk.
    ...k..kkmdkkmdk.
    ......kmdk.kmdk.
    ......kmdk.kmdk.
    .....kmmk.kmmk..
    .....kkkk.kkkk..
  `, { 2: "...kmmkmmk...k..", 3: "..kmmmmmmdk.kmk.", 4: ".kmmekmmmdk.kmk.", 5: "kmmmmmmmddk.kmdk" }),
  /** 火のたてがみに囲まれた、正面向きの獅子 */
  tategamilion: mirrored({ d: "#6b2a2a", m: "#c4512f", a: "#f77c39", l: "#ffd779", e: "#fff2c2" }, { d: "#26346a", m: "#3f5fc4", a: "#61baf7", l: "#a8f1ff" }, `
    ...k..kk
    ..kakkal
    .kalaaal
    kkaaakkk
    kalakmmm
    kaakmmmm
    klakkkmm
    kaakmekm
    kkakmmll
    .kaakmlk
    .klaakll
    ..kaaakk
    ..kklaaa
    ..kmkkal
    ..kmmkkk
    ..kkkk..
  `, 12),
  /** 金の刃の翼を背負って立つ、黒紫の隼。冠羽と赤い首巻き */
  hayabusagiri: posed({ n: "#1f1826", d: "#2f2740", m: "#4d4166", v: "#75659a", a: "#f2b632", h: "#fff0a0", o: "#b8701f", l: "#fff8ea", s: "#d3c3c9", e: "#ffc83c", r: "#e2364a", x: "#8f1d3c" },
    { n: "#3a2450", d: "#8d7fb8", m: "#cfc4ea", v: "#f4eeff", a: "#58d6e0", h: "#d8ffff", o: "#2b7fa6", l: "#fff4fb", s: "#e0b9d4", r: "#8a4fe0", x: "#50289a" }, `
    .........kkk.kk.
    ...kkkkkkhakkak.
    ..kvvmmaaakkak..
    .kvmmmmmaaaakk..
    keelrkmmmdkkkk..
    keelnlmmmdkkhhk.
    koklllllddkkhak.
    .krrrrrrrrrkhaak
    ..krrxrrxxkkhaak
    ..klllskvmmkaaak
    .kllsllkmmdkaahk
    .klllslkmddkaak.
    .kslllskmdkaaok.
    ..kssskkdkkaok..
    ..kekekkkkaok...
    ..kkkkk..kkk....
  `, { 0: "................", 1: ".........kkk.kk.", 2: "...kkkkkkhakkak.", 3: "..kvvmmaaakkak..", 4: ".kvmmmmmaaaakk..", 5: "keelrkmmmdkkkk..", 6: "keelnlmmmdkkhhk.", 7: "koklllllddkkhak.", 8: ".krrrrrrrrrkhaak", 9: "..krrxrrxxkkhaak", 10: "..klllskvmmkaaak", 11: ".kllsllkmmdkaahk" }),
  /** 太い節の尾を振り上げ、鋏を構えたサソリ */
  kuroganesasori: posed({ d: "#3a3850", m: "#6d6a8c", a: "#c392ff", l: "#e7d8ff", e: "#fa645f" }, { d: "#30433f", m: "#5c8078", a: "#8af7b1", l: "#e6ffe2" }, `
    .......kkkkk....
    ......kmmkmmk...
    .....kmkkkkmmk..
    ....klak...kkkk.
    ....klk....kmmk.
    .kkkkk.....kmdk.
    kaalk......kkkk.
    kakkmkkkkk.kmmk.
    kaakmmmmmkkkmdk.
    .kkkmmmmmkmmkdk.
    .kkkmemmmkmmkdk.
    kaakmmmmdkmdkk..
    kakkmdddkkddk...
    kaalkkkkkkkkk...
    .kkkkmkkmkkmk...
    ....kk.kk.kk....
  `, { 2: "......kkkkkmmk..", 3: ".....klak..kkkk.", 4: ".....klk...kmmk.", 5: ".kkk..k....kmdk.", 6: "kaakk......kkkk.", 7: "kakkmkkkkk.kmmk.", 12: "kakkmdddkkddk...", 13: "kaakkkkkkkkkk..." }),
  /** 長い口に歯が並び、背に鎧の鱗を立てた鰐 */
  yoroiwani: posed({ d: "#2f4d42", m: "#588264", a: "#9cc08c", l: "#eef0d8", e: "#ffc14f" }, { d: "#3b3354", m: "#705b94", a: "#a99ad6", l: "#f0eeff" }, `
    ................
    ................
    ................
    .......kk.kk.kk.
    ...kk.kakkakkakk
    ..kekkkaakaakaak
    .kkmmmmmmmmmmmmk
    kmmmmmmmmmdmmdmk
    kmmmmmmdmmdmmddk
    klklklkkmmmmmddk
    .k.k.kkmmmmmdddk
    kkkkkkmmlllmddk.
    kmmmmmmlllllkkk.
    .kkkkkmmkkkmmk..
    .....kmmk.kmmk..
    .....kkkk.kkkk..
  `, { 9: "klklklkkmmmmmddk", 10: "kkkkkkkmmmmmdddk", 11: "kmmmmmmmlllmddk.", 12: ".kkkkkklllllkkk." }),
  /** 銀の剣が花びらになった花 */
  tsurugibana: mirrored({ d: "#2f5a4c", m: "#4d9c78", a: "#94c9e7", l: "#e8faf9", e: "#ff65a7", y: "#ffe07a" }, { d: "#5a3c66", m: "#96629a", a: "#ef9a91", l: "#ffefd1" }, `
    .......k
    ......kl
    .kk...kl
    .klk..kl
    .kllk.ka
    ..klakka
    ...kaake
    kkkkkeee
    klllaeey
    kkkkkeee
    ...kkkee
    .kkk..kk
    kmmmk.km
    .kdmmkkm
    ..kkddmm
    ....kkkk
  `, 3),
  /** 横に並んだ二門の砲と、赤い照準の目を持つ履帯車 */
  hougekikarakuri: posed({ d: "#4a3f46", m: "#86654f", a: "#d28e4f", l: "#ffd38e", e: "#ff5a4a" }, { d: "#2f4653", m: "#52808e", a: "#77bbce", l: "#ccfaf1" }, `
    ................
    .......kkkkk....
    ......kallaak...
    kkkkkkkaaaaamk..
    kllaaaakmmmmmk..
    kkddddmkmkkkmk..
    kkkkkkkkmkelkk..
    kllaaaakmkeekk..
    kkddddmkmkkkdk..
    kkkkkkkkmmmddk..
    .kkkkkkkkkkkkkk.
    kmaaaaaaaaaaaamk
    kkkkkkkkkkkkkkkk
    kdkaakdkaakdkaak
    kdkmmkdkmmkdkmmk
    .kkkkkkkkkkkkkk.
  `, { 3: ".kkkkkkaaaaamk..", 4: ".kllaaakmmmmmk..", 5: ".kkdddmkmkkkmk..", 6: "kkkkkkkkmkllkk..", 7: "kllaaaakmkelkk.." }),
  /** 大小の牙が地層からせり出した岩。暗い割れ目で目が光る */
  iwanokiba: posed({ d: "#4a4552", m: "#77728a", a: "#c2ab8a", l: "#f4e4c0", e: "#ff995e" }, { d: "#3f4b60", m: "#6679a0", a: "#8fb8c6", l: "#d6fbf4" }, `
    ...k............
    ..klk...........
    ..kllk.....k....
    ..kllak...klk...
    .kkllak...klkk..
    .klllaak.kllak..
    .kllaaakkkllakk.
    kkklaakkmkkakkmk
    kmmkkkmmmmkkmmdk
    kmmmmmmmmmmmmmdk
    kmkkkkmmmkkkkmdk
    kmmkeekmkeekmddk
    kddmkkmmmkkmdddk
    .kdddmmddddmddk.
    .kmmdkkkkkkmmdk.
    .kkkkk....kkkkk.
  `, { 11: "kmmkelkmkelkmddk" }),
  /** 大きな翼膜で体を包む悪魔 */
  yaminotsubasa: mirrored({ d: "#3a2f5a", m: "#5d4a86", a: "#9468c4", l: "#dcb0f7", e: "#ff5a7c" }, { d: "#2c4258", m: "#437a92", a: "#59bac4", l: "#c6f7eb" }, `
    k.......
    kk...k..
    kak..kk.
    kamk.kmk
    kaamkkmm
    kadamkmm
    kadamekm
    kadadkmm
    kadadkmm
    kadadakl
    kakdadak
    kk.kdadk
    k...kkdd
    .....kdk
    ....kaak
    ....kkkk
  `, 9),
  /** 頭巾をかぶり、光の槍を持つ霊 */
  hikarinoyari: posed({ d: "#2c4668", m: "#5488b4", a: "#80d9ed", l: "#effbfd", e: "#f4cd67" }, { d: "#443660", m: "#8468b0", a: "#d1a2f5", l: "#fff4fe" }, `
    ............k...
    ...........klk..
    ...kkkk...kllak.
    ..kllaak..kllak.
    .kllaaaak.kkekk.
    .klkkkkak.keeek.
    .kakekekk..kek..
    .kakkkkmk..kek..
    .klaaammkkkkek..
    klaaaaaalllkek..
    klaaammmkkkkek..
    kaaammmk...kek..
    .kammmdk...kek..
    ..kkmmdk...kek..
    ....kkmdk..kek..
    ......kkk...k...
  `, { 12: ".kammmdk...kek..", 13: "..kmmddk...kek..", 14: "..kmdkk....kek..", 15: "...kk.......k..." }),
});
