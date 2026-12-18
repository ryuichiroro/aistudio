// ダークファンタジーの新顔 5 種の絵（GD 173 章）。左半分だけを描く（mirror.js で左右対称にする）。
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
  koganeibara: mirrored({ y: "#f0c850", Y: "#a87820", e: "#ff5838", w: "#fff4c8" }, { y: "#c8d4e0", Y: "#70809c", e: "#b060ff", w: "#ffffff" }, `
    ...k...k
    .k.kk.ky
    kyk.kyky
    .kyk.kyy
    k.kykkyy
    yk.kyyYy
    .kkkyyyy
    ..kyyyYY
    ..kykkyy
    ..kykeky
    ..kyykkY
    ..kYyyyk
    ...kYykw
    .kkkYYkk
    kyykYYYY
    .kkkkkkk
  `, 6),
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
});
