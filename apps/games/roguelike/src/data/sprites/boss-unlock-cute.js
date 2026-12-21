// 第3弾の 16×16。柔らかい色の面を濃い輪郭で区切る。
import { mirrored, posed } from "./mirror.js";

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const CUTE_SPRITES = Object.freeze({
  // 短い耳を両わきに伏せた、白餅の兎。
  mochiusa: mirrored({ k: "#594257", w: "#fff6eb", h: "#fffdf8", p: "#f3a9b7", d: "#d8bbce", e: "#483149" },
    { w: "#e8f9e4", h: "#f8fff4", p: "#f6bc8e", d: "#a6cdb9" }, `
    ........
    ...kkk..
    ..khhhk.
    .khwwhk.
    .kwpkwkk
    kwppkhhh
    kwpkhhww
    kwpkwwww
    kwpkweww
    kddkwewp
    .kkkpwww
    ..kwwwww
    ..kwwwww
    ..kdwwdd
    ..kwwkdd
    ...kkkkk
  `, 7),
  // 茶色い寝ぐせと、カスタード色の羽が目印の雛。
  purinhiyo: mirrored({ k: "#644938", a: "#bd764d", w: "#ffdf8e", h: "#fff1b6", p: "#e8975a", d: "#eab96e", e: "#543930" },
    { a: "#95658c", w: "#f7cce4", h: "#ffeff5", p: "#ed928d", d: "#de9cbc" }, `
    ........
    .......k
    .....kka
    ....kaaa
    ...khhhh
    ..khhhww
    ..khwwww
    ..kwweww
    ..kdwwwp
    .kddwwpp
    .kwwwdww
    .kdwwdww
    ..kddwdd
    ...kkkkk
    ....kppk
    ....kkk.
  `, 6),
  // 丸い頭をのぞかせた小さな水亀。背中は透明感のある丸い飴玉。
  amedamagame: posed({ k: "#34464d", h: "#fff4f3", p: "#ffa9bd", d: "#d77598", a: "#ffd1da", g: "#9dddbe", m: "#64ad9d", e: "#334850" },
    { p: "#9cbdf9", d: "#746abe", a: "#d3dcff", g: "#e5da8e", m: "#b4ae6d" }, `
    ................
    ................
    ....kkkkk.......
    ...khhappk......
    ..khhapppdk.....
    .khaappppddk....
    .khapppppddkkk..
    .kapppppdddkggk.
    .kppppppddkggggk
    .kkpppdddkkgegek
    kgkkkkkkkggggggk
    .kggggggggmkkkk.
    ..kggmkkkggmk...
    ..kggmk.kggmk...
    ...kkk...kkk....
    ................
  `, { 6: ".khapppppddk....", 7: ".kapppppdddkkk..", 8: ".kppppppddkkggk.", 9: ".kkpppdddkkggggk", 10: "kgkkkkkkkgggegek", 11: ".kggggggggmggggk", 12: "..kggmkkkggmkkk." }),
  // 苺の種の斑点と二枚の葉の触角。縦に並ぶ目で顔を見せる。
  ichigomushi: mirrored({ k: "#633f4b", g: "#9bd58b", l: "#66a77e", p: "#f88191", r: "#dd607a", h: "#ffbac0", s: "#ffe6a6", e: "#553b47" },
    { g: "#b8cc6c", l: "#849d59", p: "#bd9be9", r: "#9571ce", h: "#f1c8f0", s: "#fff0ca" }, `
    ........
    ..kk....
    .kggk...
    ..klgk..
    ...kkgkk
    ..kkglgg
    .khhpglg
    .khppppp
    .kppeppp
    krppeppr
    .kspppsp
    .kpppppp
    .krpsppr
    ..krrprs
    .kkkrrrr
    .k..kkkk
  `, 11),
  // 花が並ぶ蔓の輪。中の穴から背景が見え、太い下側が顔になる。
  hanakanmuri: mirrored({ k: "#3b493f", g: "#8dc58e", d: "#568c76", p: "#f4b4ca", v: "#c8b8f2", h: "#fff1d2", e: "#26332f" },
    { g: "#84bdac", d: "#4f8c83", p: "#f9cd8e", v: "#ffb2b8", h: "#fff4d7" }, `
    ........
    .....kk.
    ..kk.kpk
    .kvvkpvh
    .khvpvpk
    .kvpkkgg
    kpgk....
    khgk....
    .kggkkkk
    .kpggggg
    .kggeggg
    .kggeggg
    ..kpgggd
    ..kdgggg
    ...kggkk
    ...kkkk.
  `, 7),
  // まるい白石を二つ積んだ姿。小枝の腕と小石のボタン。
  yukidarumo: mirrored({ k: "#475766", w: "#f0f7f5", m: "#bfdae4", d: "#8ca8bd", h: "#ffffff", o: "#eeac87", e: "#586477" },
    { w: "#f3eafa", m: "#d4c5e9", d: "#a390c3", h: "#fff6ff", o: "#f4c977" }, `
    ........
    .....kkk
    ....khhh
    ...khhww
    ...khwww
    ...kweww
    ...kmewo
    ....kmww
    .k.kkddd
    ..kkhwww
    ..khwwwe
    ..kwwwww
    ..kwwwwe
    ..kmwwww
    ...kmmmm
    ....kkkk
  `, 13),
  // 星屑の粒をこぼす、尾の長い小さな霊。
  hoshikuzu: posed({ k: "#66577d", v: "#beaef1", d: "#9984cc", h: "#fff2cc", m: "#e6d9ff", e: "#594571", p: "#f4b4d8" },
    { v: "#9ddbd9", d: "#6baebc", h: "#fff4b5", m: "#d4fff5", p: "#f6c2a1" }, `
    ..........h.....
    .....kk..hhh....
    ....kmmk..h.....
    ...kmhhmk.......
    ..kmhmvvkk......
    ..kmmvvvvmk.....
    .kmmvevvevmk....
    .kmvvpvhpvmk....
    ..kmvvvvmvdk....
    ...kkmvvdddk..h.
    .....kdddvvk.hhh
    ......kddvmk..h.
    .......kdmk.....
    .......kkk......
    .........m......
    ...........h....
  `, { 0: "................", 1: ".....kk...h.....", 2: "....kmmk.hhh....", 3: "...kmhhmk.h.....", 9: "...kkmvvdddk....", 10: ".....kdddvvk..h.", 11: "......kddvmk.hhh", 12: "......kdmk....h.", 13: "......kkk.......", 14: "........m.......", 15: "..........h....." }),
  // 色板を継いだ小箱。ふたの下に顔、横からバネの腕。
  omochabako: mirrored({ k: "#40354e", g: "#8acdbb", m: "#59a9a2", y: "#ffd692", o: "#e49b76", p: "#e8a9d0", e: "#4e3b55", h: "#fff0bc" },
    { g: "#c7b2eb", m: "#9386ca", y: "#aee4c8", o: "#71bca6", p: "#f2c39a" }, `
    ........
    ........
    ....kkkk
    ...khhyy
    ..kyyyoy
    ..kkkkkk
    ..kggegg
    ..kgpggh
    kkkgmggm
    kykgmgyy
    .kmkmgyy
    ..kmmmmo
    ...kkkkk
    ....kk..
    ...kppk.
    ...kkkk.
  `, 6),
  // 豆粒の角と、後ろでくるんと巻いた尾。
  chibitsuno: posed({ k: "#594465", v: "#c4a5e8", d: "#9c7bc9", h: "#e5cff5", o: "#ffe1ac", e: "#513d59", p: "#f9aec6" },
    { v: "#f3a5b1", d: "#cf758c", h: "#ffced2", o: "#fff0b7", p: "#ffe0a1" }, `
    ................
    ................
    ....k...k.......
    ...kok.kok......
    ...khkkkhk......
    ..khhvvvvvk.....
    .khvvhvvhvvk....
    .kvvevvvevvk..k.
    .kvvpvovpvvk.kvk
    ..kdvvvvvdk.kdk.
    ...kkvvvkk.kvk..
    ...kvhdvvkkvdk..
    ...kdvvvdddkk...
    ..kvvkkkkvvk....
    ..kkk...kkkk....
    ................
  `, { 7: ".kvvevvvevvk....", 8: ".kvvpvovpvvk.kk.", 9: "..kdvvvvvdk.kdvk", 10: "...kkvvvkk.kdk..", 11: "...kvhdvvkkvdk.." }),
  // ミルク色の長毛と一房の大きなしっぽ。
  milkneko: posed({ k: "#38374e", w: "#f7f0e5", d: "#c5c5d9", h: "#fffbf6", p: "#e6a7b9", e: "#3a3f5c" },
    { w: "#e8eafa", d: "#aeb6dc", h: "#faf7ff", p: "#eeb5a0" }, `
    ................
    ................
    ..k......k......
    ..khk..khk......
    ..kwpkkpwk......
    .khhhhhwwwk.....
    .khwewwewwk..kk.
    khwwewwewwwkkhwk
    .kwwwppwwwkwhhwk
    ..kwwwwwwkwhwdk.
    ..khwwwwwwhwdk..
    ..khwwwwwddddk..
    ..kwwwwwwwddk...
    ..kwkddkwwkk....
    ..kkk..kkk......
    ................
  `, { 6: ".khwewwewwk.....", 7: "khwwewwewwwk.kk.", 8: ".kwwwppwwwkkhwwk", 9: "..kwwwwwwkwhhwdk", 10: "..khwwwwwwhwddk." }),
});
