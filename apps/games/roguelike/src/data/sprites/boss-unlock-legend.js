// 第5弾の16×16。白い石や羽根に金の装飾を添え、夜や海は差し色で分ける。
import { mirrored, posed } from "./mirror.js";

const gold = Object.freeze({ w: "#fff7dd", s: "#c4b8b0", G: "#ffe58b", g: "#ca8b36", c: "#74533d" });
const water = { e: "#8ce1e4", c: "#308a99", a: "#156375" };
const leaf = { e: "#b5c599", a: "#667e4a", c: "#523c66" };
const night = { b: "#28223e", B: "#504872", z: "#8b79bc", W: "#fff4cb" };
const dawn = { r: "#713b68", R: "#c75978", f: "#ff997e", z: "#bc91bb" };

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const LEGEND_SPRITES = Object.freeze({
  // 月桂冠を頂く白獅子。金の鬣が顔を放射状に囲む。
  gekkeishishi: mirrored({ ...gold, ...leaf, x: "#2a2030" },
    { g: "#8a7fc0", G: "#d8ccff", e: "#e7dc8c", a: "#a08a3c" }, `
    ........
    ....ka.k
    ..kkaeka
    .kgkeaae
    .kGgkkee
    kgGgwwwG
    kGgwwwww
    kgGwgxww
    kGgwwwww
    kgGgwwsk
    .kGgwwsk
    .kkgGwss
    ..kwkGgG
    ..kwwkgG
    .kwwskkg
    .kkkkkkk
  `, 10),
  // 大きな日輪を背負い、両翼を掲げる白い鳥。
  taiyouba: mirrored({ ...gold, x: "#3a2434" },
    { g: "#bd5f3f", G: "#ffbd6c", s: "#b8ccdc" }, `
    .......g
    ..g...kk
    ...g.kGG
    ....kGgg
    g..kGgkk
    .k.kgkww
    kwkkgkxw
    kwwkgkwG
    kwswkkwg
    .kwswkww
    .kswwwww
    ..kswwsw
    ...kkwws
    ....kGkw
    ...kGkkg
    ....k..k
  `, 11),
  // 金の冠をかぶった白い海馬。波のたてがみと、渦を巻く魚の尾を持つ。
  uminouma: posed({ ...gold, ...water, x: "#123c4c" },
    { e: "#a7a0e8", c: "#605eb5", x: "#2c2860" }, `
    .....G.G........
    ....kGgGk.......
    ....kwwwkee.....
    ...kwwwwkcee....
    ..kwwxwwkecek...
    .kwwwwwwwkcek...
    .kswkkwwwkeck...
    ..kk.kwwwkcek...
    ....kswwwwkk.kk.
    ..kkwwwwwwwkkeek
    .kwwkswwwwekkcek
    .kkk.kwwweckkck.
    ...kkkkeeccekck.
    ..kwwkkkceecck..
    ..kkk...kkkkk...
    ................
  `, { 2: "....kwwwkke.....", 3: "...kwwwwkece....", 4: "..kwwxwwkcek....", 5: ".kwwwwwwwkeck...", 6: ".kswkkwwwkcek...", 7: "..kk.kwwwkeck..." }),
  // 渦巻の柱頭と縦溝を持つ神殿の柱。溝の影で金の目が光り、拳を下げる。
  dairiseki: mirrored({ ...gold, x: "#3a3040" },
    { g: "#5c7eba", G: "#a8d8ff", s: "#9b9dbe" }, `
    ........
    .kkkkkkk
    kwwGGGGG
    kwkkwwww
    kwgkwsss
    .kkkkkkk
    ...kwsws
    ...kwxGx
    ...kwsws
    .kkkwsws
    kwskwsws
    kwskwsgG
    .kkkwsws
    ..kGGggg
    .kwwwwss
    .kkkkkkk
  `, 8),
  // 銀葉と紫の実の冠を茂らせ、白い衣をまとった小さな精。
  olivemori: mirrored({ ...gold, ...leaf, c: "#8a5ab0", x: "#33402c" },
    { e: "#f0c67e", a: "#a87848", c: "#b03c58" }, `
    ...ke.ke
    ..keakea
    .keakcke
    keakeaae
    .kakaaea
    keeakggg
    .kkkwwwG
    ...kwwww
    ...kwxww
    ...kwwws
    ..kkkwww
    .kwwkGGG
    .kwkwwsw
    ..kkwsww
    ..kwwsws
    ..kkkkkk
  `, 4),
  // 渦を巻く金の腕に弦を張った竪琴。白い共鳴胴が顔になる。
  tategoto: mirrored({ ...gold, x: "#473b70" },
    { g: "#9b67a4", G: "#efbef0", x: "#343b67" }, `
    ..kkk...
    .kGGgk..
    .kGkGk..
    .kgkkkkk
    ..kGkggG
    ..kGkkkk
    .kGgk.G.
    .kGk..G.
    .kGk..G.
    .kGgk.G.
    ..kGgkkk
    .kwwwwww
    .kwwxwww
    .kswwwgg
    ..kkssss
    ..kGkkkk
  `, 8),
  // 額に金の紋、大きな金の目。閉じた翼に星を散らした夜の梟。
  yorunofukuro: mirrored({ ...gold, ...night, x: "#1a1430" },
    { b: "#1e3d48", B: "#335c74", z: "#6eacc4" }, `
    ........
    ..kk....
    ..kBkkkk
    ..kBBbbG
    .kBkkkbG
    .kkGGGkb
    .kkGxGkg
    kBkGGGkg
    kBbBkkkk
    kzbBbwws
    kBGbbwsw
    kbBbbsww
    kbbGbkws
    .kbbbkkw
    ..kkkkgk
    .....kkk
  `, 11),
  // 金の縁取りがある夜空色の石碑。上に星座、下に光る目を刻む。
  hoshinoishi: posed({ ...gold, ...night },
    { b: "#392036", B: "#663754" }, `
    ................
    .....kkkkkk.....
    ...kkGGggggkk...
    ..kGgkkkkkkggk..
    ..kGkbbBBbbkgk..
    .kGkbWbBBbbbkgk.
    .kGkbgbbbbWbkgk.
    .kGkbbgbbgbbkgk.
    .kGkbbbWgbbbkgk.
    .kGkbbbbbbbbkgk.
    .kGkbWWbbWWbkgk.
    .kGkbWWbbWWbkgk.
    .kGkbbbbbbbbkgk.
    kwwwwwsssssssssk
    kwsskkkkkkkksssk
    .kkk........kkk.
  `, { 5: ".kGkbGbBBbbbkgk.", 6: ".kGkbgbbbbGbkgk.", 8: ".kGkbbbGgbbbkgk.", 10: ".kGkbbbbbbbbkgk." }),
  // 三つ首の黒い番犬。金の目を光らせ、胸に門の鍵を下げる。
  mefunoinu: mirrored({ ...gold, ...night, b: "#352d55", B: "#6a5c9e" },
    { b: "#23394c", B: "#4d7690", g: "#5f9fa7", G: "#b7f6f3" }, `
    .....k..
    .....kk.
    .kk..kBk
    .kBk.kBB
    .kBBkkbB
    kbBBkbGb
    kGbGkbbb
    kbbbkbbB
    kkbkkkbk
    .kkbbkww
    ..kBbbkk
    ..kBbbgg
    ..kbBbkG
    ..kbbkkG
    .kBbbkkg
    .kkkkkkk
  `, 10),
  // 割れて傾いた光輪と金の冠。黒い翼は内側だけ朝焼け色に燃え、羽根が落ちる。頬に火の涙。
  akatsukiten: posed({ ...gold, ...dawn, x: "#3c2450" },
    { r: "#363f78", R: "#646db6", f: "#9ba7eb", z: "#c8e0ff", x: "#1e2450" }, `
    .....GGGg.......
    ....G....g..g...
    .kk..GkkkkG..kk.
    kxxk.kGgGgk.kxxk
    kxrkkzzzwzzkkrxk
    kxrRkzzwwwzkRrxk
    kxrRkzxwwxzkRrxk
    kxrRkzfwwwzkRrxk
    kxrRfkswwskfRrxk
    kxrRfkxGGxkfRrxk
    kxkRfkxrrxkfRkxk
    .k.kfkxRrxkfk.k.
    ...kfkxrRxkfk...
    ....kkxRrxkk....
    ..z...kffk......
    .......kk....z..
  `, { 1: "....G.......g...", 14: "......kffk......", 15: "..z....kk...z..." }),
});
