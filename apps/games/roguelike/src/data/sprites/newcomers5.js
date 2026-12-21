// ダークファンタジーの 5 種（GD 173 章）とポップな 5 種（GD 174 章）の絵。左半分だけを描く（mirror.js で左右対称にする）。
import { mirrored } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER5_SPRITES = Object.freeze({
  kuchihakishi: mirrored({ y: "#e8bc48", m: "#788090", M: "#484e60", e: "#ffd060", c: "#7c2c38", w: "#dce4ec" }, { y: "#b8c8d8", m: "#8c6c54", M: "#58402c", e: "#70e8ff", c: "#2c4c78" }, `
    .k...k.k
    kyk.kykk
    kyykyyky
    .kyyyyyy
    ..kmmmmm
    .kmmmmmk
    .kmkkkmk
    .kmkeekk
    .kmkkkmk
    ..kmMmkk
    kkkkmMkw
    kmmkkkkw
    kMmkcckw
    kkkccckw
    .kcckckw
    .kk.k.kw
  `, 4),
  koganeibara: mirrored({ y: "#f4cc50", Y: "#a87420", e: "#ff5030", w: "#fff6cc", r: "#d83a50" }, { y: "#d0dcea", Y: "#70809c", e: "#b060ff", w: "#ffffff", r: "#5a6ad0" }, `
    ......kk
    .kk..krr
    kwyk.krr
    .kyykkkr
    ..kyyyyk
    kkkyYYYy
    wyyYkkkk
    kkyYkeek
    .kyYkkek
    kkyyYkkk
    wyyyyYYY
    kkkyyyyy
    ..kYYyyy
    kkyyYYYY
    kwyYkkYY
    kkkkk.kk
  `, 12),
  hainomiko: mirrored({ o: "#ff8830", y: "#ffe080", w: "#d8d0c8", W: "#a09488", e: "#ffb040", a: "#4c4450", A: "#302c38" }, { o: "#48a0f0", y: "#d0f4ff", w: "#e8d0d8", W: "#b08c9c", e: "#68e8ff", a: "#604838", A: "#403024" }, `
    ...kkkkk
    ..koyoyo
    .koykkkk
    .kokwwww
    .kykwwww
    .kokwkkk
    .kykkeek
    .kokwkkk
    ..kkwWww
    ..kwWwWw
    .kkwwwww
    kaakkkkk
    kaaakkoo
    kaAaakoy
    kaAAaakk
    .kkkkkkk
  `, 4),
  mukuroryuu: mirrored({ b: "#d8ccb0", w: "#fff8e0", e: "#ff6030", r: "#782c38", R: "#4c1c28" }, { b: "#98a8b8", w: "#e8f4ff", e: "#68ff90", r: "#385870", R: "#203848" }, `
    k.......
    kbk...kk
    kbbk.kbb
    .kbbkbbb
    ..kbbbbb
    ..kkkbbb
    ..kekkbb
    ..kkekbb
    ...kbbbb
    k..kbbkb
    rk.kbbbb
    rrkkwkwk
    krrkkkkk
    krRkkwkw
    kRrRkbbb
    .kkkkkkk
  `, 4),
  tomuraigane: mirrored({ g: "#8c8058", G: "#5c5238", e: "#78d8e8", r: "#b09860" }, { g: "#587c84", G: "#385058", e: "#ffb860", r: "#88b0b8" }, `
    .....kkk
    ....kk.k
    .....kkk
    ...kkggg
    ..kggggg
    ..kgGggg
    .kggkkgg
    .kggkekg
    .kggkekg
    .kgGgkgg
    .kggekkk
    kgggekkk
    kgGGGGGG
    kkkkkkkk
    ..k.k.kr
    ..k.k.kk
  `, 5),
  dongryuu: mirrored({ t: "#6c4420", c: "#b87838", C: "#885020", y: "#fff0a0", g: "#88d860", w: "#ffffff", p: "#ff9ca8", G: "#58a840", b: "#fff0c0" }, { c: "#e070a0", C: "#b04878", g: "#70d0e8", G: "#4098b8" }, `
    ......kk
    ......kt
    ..k.kkkk
    .kykcccc
    .kkcCcCc
    .kcccccc
    kcCcCcCc
    kkkkkkkk
    .kgggggg
    .kgwkggg
    .kgkkggg
    .kpggggk
    .kkggggg
    kgkkbbbb
    kgGkbbbb
    .kkkgkkk
  `, 12),
  karamenya: mirrored({ r: "#ff4860", c: "#a85820", p: "#ffa8b0", C: "#783810", y: "#ffe078", Y: "#e8b048", w: "#ffffff" }, { c: "#f078a8", C: "#c04c80", y: "#fff0f0", Y: "#e8c0d0", r: "#68c848" }, `
    ......kk
    .kk..krr
    kcck.krr
    kcpckkkk
    kccccccc
    kcCccccc
    kccccccc
    kcyccycc
    kyyccyyy
    kyyyyyyy
    kykwyyyy
    kykkyyyk
    kpyyyyky
    kYyyyyyy
    .kYYYYYY
    kkkkkkkk
  `, 9),
  konpeigoro: mirrored({ p: "#ff98c8", P: "#d8609c", w: "#ffffff", c: "#ffd0e0" }, { p: "#88e0d8", P: "#48a8b0", c: "#d8fff0" }, `
    ......kk
    .....kpp
    ..kk.kpw
    .kppkkpp
    .kpppppp
    ..kppppp
    .kkppppp
    kppkwppp
    kppkkppp
    kpppppkp
    .kkcpppk
    ..kppppp
    .kPppppp
    .kPPkkPP
    ..kk..kP
    ......kk
  `, 5),
  hoshikujira: mirrored({ y: "#ffe860", b: "#4860c0", w: "#f0f4ff", W: "#b8c4e8", p: "#ff98b8" }, { y: "#ff90c0", b: "#9058b8", w: "#fff0f8", W: "#e0b8d8" }, `
    .......k
    ......ky
    ....kkyy
    .....kyy
    .....kkk
    ...kkbbb
    ..kbbbbb
    .kbbybbb
    .kbkwbbb
    kkbkkbbb
    kbpbbbbk
    kbbwwwww
    kkkwwWww
    .kkwwwww
    ..kkwwWw
    ...kkkkk
  `, 6, { 0: ".......y", 1: "........", 2: "......ky", 3: "....kkyy", 4: ".....kyy" }),
  tejinapen: mirrored({ h: "#584078", r: "#ff4860", b: "#3c5078", B: "#283858", w: "#ffffff", y: "#ffb838" }, { h: "#c04060", r: "#48c0f0", b: "#58a090", B: "#387068" }, `
    ....kkkk
    ....khhh
    ....khhh
    ....krrr
    ..kkkkkk
    ...kbbbb
    ..kbwwbb
    ..kbwkwb
    ..kbwkwy
    ..kbwwyy
    .kkkwwkr
    kbbkrrkr
    kbBkwwkk
    .kkkwwwk
    ...kwwww
    ...kyykk
  `, 14),
});
