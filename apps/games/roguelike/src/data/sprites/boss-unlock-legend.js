// 第5弾の16×16。白い石や羽根に金の装飾を添え、夜や海は差し色で分ける。
import { mirrored, posed } from "./mirror.js";

const gold = Object.freeze({ w: "#fff7dd", s: "#c4b8b0", G: "#ffe58b", g: "#ca8b36", c: "#74533d" });
const water = { e: "#8ce1e4", c: "#308a99", a: "#156375" };
const leaf = { e: "#b5c599", a: "#667e4a", c: "#523c66" };
const night = { b: "#28223e", B: "#504872", z: "#8b79bc", W: "#fff4cb" };
const dawn = { r: "#713b68", R: "#c75978", f: "#ff997e", z: "#bc91bb" };

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const LEGEND_SPRITES = Object.freeze({
  // 冠をかぶって座る白獅子。葉の輪から耳と鬣が張り出る。
  gekkeishishi: mirrored({ ...gold, ...leaf }, { g: "#ada97b", G: "#fff0aa", e: "#d7e4a3" }, `
    ........
    .....kg.
    ...kgkk.
    ..kgkk.g
    ..kgkggg
    .kwkkgkw
    kwsswwww
    kwsskwkw
    kwswwwwk
    .kswwwwk
    .ksswwkk
    .ksswwws
    ..kwwssw
    .kswwkww
    .kwwskww
    ..kkkkkk
  `, 0, { 8: "kwswwswk" }),
  // 細い日輪を背負って急降下する白い鳥。
  taiyouba: mirrored(gold, { g: "#bd6f3f", G: "#ffbd6c", s: "#b8ccdc" }, `
    ......g.
    ...g..g.
    ....gkgg
    ..g.kGg.
    ...kg...
    .k.kg...
    .kwkg.wk
    kwskgkww
    .kwswkwk
    ..kwskww
    ...kwkkg
    ....ksww
    .....kwk
    ......kw
    ......ks
    ........
  `, 0, { 8: ".kwswkww", 9: "..kwskwk" }),
  // 波のたてがみと渦尾を持つ、水から跳ね上がる海馬。
  uminouma: posed({ ...gold, ...water }, { e: "#a7a0e8", c: "#605eb5", a: "#413c83" }, `
    ................
    .......k...kwk..
    ......kek.keeck.
    .....kwskkecwk..
    ....kwkwwkeck...
    ....kwwwweecwk..
    ...kwwksweceek..
    ....kkkkwseck...
    .......kwscwk...
    ..kek..kwsck....
    .kecwk.kweck....
    ..kwcekkeecwk...
    ...keweecccwk...
    ....kkkwwwwkk...
    .......kkkk.....
    ................
  `, { 1: ".......k....k...", 3: ".....kwskkeeck.." }),
  // 渦巻飾りの柱頭と段のある台座。大きな拳と脚で歩く。
  dairiseki: mirrored(gold, { g: "#8c9eba", G: "#d7ebff", s: "#9b9dbe" }, `
    ........
    ...kkkkk
    ..kwGgww
    ..kwksgs
    ...ksksw
    ....kwws
    ....ksww
    ..kkksww
    .kwskwsw
    kwsskwsw
    kwkkkssw
    .kkswwwg
    ..kwGgss
    ..kkkkkk
    ..kwwk..
    ..kkkk..
  `, 0, { 14: "..kswk.." }),
  // 枝を横に担いだ小さな精。銀葉の隙間に紫の果実。
  olivemori: posed({ ...gold, ...leaf }, { e: "#e1b671", a: "#8d7157", c: "#6a325c" }, `
    .....ke.........
    ....kee..ke.....
    ..k.kca.kee.....
    .kek.kakkca.ke..
    ..keakakakkkewk.
    ...kkagagakeck..
    ...kggagakkkk...
    ..kwkkaggk......
    .kwkswkgggk.....
    .kwwskkswwk.....
    ..kwwwwsskwk....
    ...kswskwwsk....
    ...kcewweck.....
    ..kwkkcekwsk....
    ..kk..kk.kk.....
    ................
  `, { 2: "..k.kca.kee..e..", 10: "..kwwswsskwk...." }),
  // 横に広がった腕、縦の金弦、歯車の共鳴胴。
  tategoto: mirrored({ ...gold, W: "#fffdf5", b: "#473b70" }, { g: "#9b67a4", G: "#efbef0", b: "#343b67" }, `
    ........
    ..kk....
    .kGgk...
    .kwwk...
    ..kwg...
    ..ksgwG.
    ..ksgwG.
    ...kwgG.
    ...ksggw
    ...kGgww
    ..kswkbw
    ..kwskgg
    ..ksGGww
    ...kkgkk
    ...kck..
    ...kk...
  `, 0, { 11: "..kwskgW" }),
  // 羽根に金色の星を散らした、翼を広げる夜の梟。
  yorunofukuro: mirrored({ ...gold, ...night }, { b: "#1e3d48", B: "#335c74", z: "#6eacc4" }, `
    ........
    .....k..
    .....kbk
    ....kbBw
    ....ksww
    ....kwkk
    ...kkwbG
    .kkBbkww
    kbbWbBkg
    kbbzbBww
    .kBbbzsk
    .kbzgbsw
    ..kkbBks
    ....kkkw
    ......kg
    ......kk
  `, 0, { 6: "...kkwsw", 11: ".kbzbgsw" }),
  // 夜空色の石板に三角形の星座。白い破断面が光る。
  hoshinoishi: posed({ ...gold, ...night }, { b: "#392036", B: "#663754", z: "#a2567c" }, `
    ................
    .......kkk......
    ......kwsskk....
    ....kkwBbwskk...
    ...kwbBbzbbssk..
    ..kwBbGbzbbbssk.
    ..kwBgBbzbbwbsk.
    ..kwGbbbgGbbbsk.
    ..ksBgBgBzGsskk.
    ..ksbBGbbbwwsk..
    ...kswwsswssk...
    ...kkgssssgkk...
    ..kssk.kkskssk..
    ..kkkk...kkkk...
    ................
    ................
  `, { 4: "...kwbBbWbbssk..", 7: "..kwGbbbgWbbbsk." }),
  // 青銅の鍵を提げた黒い番犬。胸を低く、耳を立てた横向き。
  mefunoinu: posed({ ...gold, ...night }, { b: "#23394c", B: "#425c77", g: "#799fa7", G: "#b7f6f3" }, `
    ................
    ...........kk...
    ..........kBkk..
    .........kBBkbk.
    .........kbBBbk.
    ..kk...kkBbBbGk.
    .kBbk.kkBbBBbbkk
    ..kbkkBBbBbkbbbk
    ...kBBbBbBbkkkk.
    ...kbBbBbbckgk..
    ...kbbbBbk.kGk..
    ...kbkBbk..kgGk.
    ...kk.kBk...kk..
    .....kbk........
    .....kk.........
    ................
  `, { 5: "..kk...kkBbBbbk.", 13: "......kk........" }),
  // 金冠をかぶった悪魔。上に開いた羽根から朝焼けの色が落ちる。
  akatsukiten: mirrored({ ...gold, ...dawn }, { r: "#363f78", R: "#646db6", f: "#9ba7eb" }, `
    ........
    .......k
    k.....kg
    kr.k..kG
    krkrk.gg
    .krrkwkw
    .kRfkwkk
    ..kRfkww
    .kfRrkws
    ..kfrrkw
    ..kfrRkw
    ...krrks
    ....kkkz
    .....krk
    .....k.g
    ........
  `, 0, { 7: "..kRfksw", 13: ".....kRk" }),
});
