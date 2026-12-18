// 新顔 20 種の絵の後半 10 種（GD 173 章）。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER4_SPRITES = Object.freeze({
  yukizukin: mirrored({ w: "#f4fcff", c: "#a8d0e8", h: "#384868", f: "#f8dcd0", p: "#f0a0a8", b: "#5888c8", B: "#385c98" }, { c: "#f0b8d0", h: "#885838", b: "#c85878", B: "#903850" }, `
    .....kkk
    ...kkwww
    ..kwwwww
    .kwwwwww
    kwwwcccc
    kkkkkkkk
    ..khffff
    ..khfkff
    ..khfkff
    ..khpfff
    ..kkffkk
    .kbbkkkk
    kbbbbbbb
    kfkbbBbb
    .kkbBbbb
    ...kkkkk
  `, 3),
  koorijika: mirrored({ c: "#a0ecff", b: "#8c7898", B: "#5c4c6c", w: "#f0ecf8", e: "#40e0ff" }, { c: "#ffd888", b: "#d0a078", B: "#986848", w: "#fff8e8", e: "#ff6048" }, `
    k.k.....
    kckck...
    kcckck..
    .kccck..
    ..kcckkk
    kk.kkbbb
    kbkkbbbb
    .kkbbbbb
    ..kkkbbb
    ..kbekbb
    ..kbbbww
    ...kbwww
    ...kbwkk
    ...kkwww
    ..kBBkkk
    ..kkkkkk
  `, 7),
  kibaazara: mirrored({ b: "#7098b0", B: "#48687c", w: "#f4f4ec", e: "#ff6040" }, { b: "#b08878", B: "#785448", w: "#fff0d0", e: "#60e8ff" }, `
    ........
    .....kkk
    ...kkbbb
    ..kbbbbb
    .kbbbbbb
    .kkkbbbb
    .kbekkbb
    .kbbbwww
    kkbbwwkk
    kbbbwwww
    kbbbkwkk
    kbBbkwkb
    kkBBkwkB
    kBkBBkBB
    kBBkBBBB
    .kkkkkkk
  `, 4),
  hikuimushi: mirrored({ h: "#584858", r: "#a83838", w: "#fff0c0", d: "#484050", D: "#2c2834", o: "#ff8838" }, { h: "#b89858", r: "#3878a8", d: "#d8d0b8", D: "#a09878", o: "#48c8f0" }, `
    ......kk
    .k...kkh
    kk...khh
    khk..khh
    .khkkkhh
    ..kkrrrr
    ..krwrrr
    .kkkkkkk
    kdddddkd
    kdoddkod
    kddodkdd
    kDdoddko
    kDdddokd
    .kDdddkd
    kkkDDDkD
    kk.kkkkk
  `, 10),
  honedori: mirrored({ w: "#f0e8d0", e: "#ff5850", y: "#d0a048" }, { w: "#a8b8d8", e: "#f8f060", y: "#e07890" }, `
    ....kkkk
    ...kwwww
    ..kwwwww
    ..kwkkww
    ..kwkeww
    ..kwwwyy
    k..kwwyy
    kk..kkky
    kwkkkwkk
    kwwkwwww
    .kwkkkkk
    kkwkwwww
    kwkkkkkk
    .kk.kwww
    ....kkkk
    ....ky..
  `, 10),
  hakamori: mirrored({ s: "#98a098", S: "#646c68", e: "#88f0d0", g: "#70a850", G: "#44702c" }, { s: "#c0a890", S: "#887058", e: "#ffb050", g: "#b878c0", G: "#784c88" }, `
    ...kkkkk
    ..ksssss
    .kssSSSS
    .ksssssS
    .kskkkss
    .kskeeks
    .ksskkkS
    kksSssss
    ksksssSS
    kSkssssS
    ksksssss
    kSksgsss
    kSkSggss
    kkkSSSSS
    gkkkkkkk
    GgGggGgG
  `, 7),
  odoriginu: mirrored({ p: "#d04878", P: "#8c2c54", y: "#f8d060", w: "#fff0f8" }, { p: "#4890c8", P: "#2c5c90", y: "#f0f0f0" }, `
    .....kkk
    ....kyyy
    .....kkk
    ...kkpkw
    .kkpppkw
    kppppppk
    kpPkpppp
    kPk.kppp
    kk..kyyy
    ....kyyy
    ...kpppp
    ..kppPpp
    .kppPppP
    kppPppPp
    kPPkPPkP
    .kk.kk.k
  `, 9),
  orugorin: mirrored({ p: "#f8a8c0", y: "#e8c050", r: "#904838", R: "#602c28", c: "#b8c0c8", w: "#ffffff" }, { p: "#a0e8f0", y: "#e0e0e8", r: "#385890", R: "#243860" }, `
    ......kk
    .....kpp
    ......kp
    .....kpp
    kkkkkkkk
    kyyyyyyy
    krrrrrrr
    krkkkkkk
    krkcwcwc
    krkcwcwc
    krkkkkkk
    krrwkrrr
    krrkkrrr
    krrrrrkk
    kRRRRRRR
    kkkkkkkk
  `, 6, { 1: "........", 2: ".....kpp", 3: "......kp", 4: ".....kpp" }),
  yoroimaga: mirrored({ w: "#f0e4c8", m: "#707888", M: "#444a5c", e: "#ff4848", p: "#8848a0", P: "#582c70" }, { m: "#c09848", M: "#806028", e: "#60f0ff", p: "#a84040", P: "#702828" }, `
    kk......
    kwk.kkkk
    kwwkmmmm
    .kwmmmmm
    ..kmkkkk
    ..kmkekk
    ..kmkkkk
    ..kMmmkm
    .kkkMmkm
    kmmkkkkk
    kmMkpppp
    kkkkpMMp
    kmkkpppp
    kkkPPkkk
    ..kmmk..
    ..kkkk..
  `, 12),
  tsukiyomaga: mirrored({ y: "#f8e078", p: "#585090", P: "#343060", e: "#ff5c78" }, { y: "#d0f0ff", p: "#903c50", P: "#5c2034", e: "#ffe858" }, `
    .kk.....
    kyk.....
    kyk..kkk
    kyykkppp
    .kyykppp
    ..kkpppp
    .kppkkkk
    .kpkkkkk
    kppkekkk
    kppkeekk
    kpPkkkkk
    kpPPkkkk
    kPpPPkyk
    .kPpPPkP
    .kPkPkPP
    ..k.k.kk
  `, 5),
});
