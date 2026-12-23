// 第4弾の 16×16。姿勢や持ち物が輪郭に出るよう、非対称の形を多く使う。
import { mirrored, posed } from "./mirror.js";

/** @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const MYSTERIOUS_SPRITES = Object.freeze({
  // 大きな角の悪魔が、署名と赤い封蝋のある契約書を両手で突き出す。
  yakusokumaga: posed({ v: "#654389", p: "#9c62ba", h: "#c591da", d: "#442d66", e: "#ffdb70", w: "#fff0bd", s: "#e7c98a", g: "#ab7953", t: "#714952", r: "#d23654", f: "#ff7694" },
    { v: "#315d70", p: "#428f95", h: "#75cbbb", d: "#203c58", r: "#a568cf", f: "#e9a4f5" }, `
    ..kk........kk..
    .khk........kpk.
    .kvpk.kkkk.kpdk.
    ..kvpkhppvkpdk..
    ...kkhppppvkk...
    ...khppppppvk...
    ...kpeeppeevk...
    ...kpekppkevk...
    ...kvpwwwwpdk...
    kkkpvkkkkkkpvkkk
    kwwpvwwwwwwpvssk
    kgkwwttwtttwskgk
    .kkwwwwwwwrfrkk.
    ..kwttwttwrrrk..
    ..kswwwwwwrrrk..
    ..kkkkkkkkkkkk..
  `, { 0: "................", 1: "..kk........kk..", 2: ".khk........kpk.", 3: ".kvpk.kkkk.kpdk.", 4: "..kvpkhppvkpdk..", 5: "...kkhppppvkk..." }),
  // 上に足、下に大きな頭と角。口は目より上にあり、尾は横で鉤に曲がる。
  sakasamaga: posed({ a: "#513581", p: "#8852b1", h: "#c280df", d: "#3c2d61", m: "#b44b75", r: "#ef7292", s: "#ffacc1", e: "#ffe277", g: "#c7bded", w: "#eee4ff", t: "#704365" },
    { a: "#236d77", p: "#329e96", h: "#8ce4bf", d: "#254c55", m: "#c85c41", r: "#fb9865", s: "#ffd194", t: "#7c4542" }, `
    .....kk..kk.....
    ....kppkkppk....
    ....kkakkakk....
    .....kakkak..kk.
    .....kaaaak.krk.
    ....kappppak.kmk
    ....kassssakkmk.
    ...kkaappaamtk..
    ..khpppppppdk...
    .khpprrrrrpddk..
    .kppppppppppdk..
    .kppekpppkepdk..
    ..kkpppppppkk...
    ..kgkkkkkkkgk...
    ..kgwk...kwgk...
    ...kk.....kk....
  `, { 3: ".....kakkak.....", 4: ".....kaaaak..kk.", 5: "....kappppak.krk" }),
  // 胴の前に二枚の面を並べて構える。左が笑い顔、青い右が泣き顔。
  usonakimaga: posed({ v: "#604185", p: "#9e69bd", h: "#d099e4", d: "#47335d", w: "#fff0d4", s: "#e1bca5", r: "#df647d", t: "#7c415b", b: "#6ab6d4", c: "#aff0f1", m: "#315a86", e: "#ffe181" },
    { v: "#2b6065", p: "#509d82", h: "#96d6a0", r: "#e48c43", t: "#844f4b", b: "#967dd8", c: "#e1c9fc" }, `
    .....k....k.....
    ....kpk..kpk....
    ....khpkkppk....
    ....khppppdk....
    ....kpeppedk....
    ....kppppppk....
    .kkkkkkppkkkkkk.
    kwwwwwkppkccccck
    kwtwtwkppkcmcmck
    kwtwtwkvvkcmcmck
    krwwwrkvvkbmmmbk
    kwrrrwkvvkmcccmk
    .ksssskvvkbbbbk.
    ..kkkkkvvkkkkk..
    .....kvkkvk.....
    .....kk..kk.....
  `, { 4: "....kpkppkdk....", 12: ".ksssskvvkbbbbk." }),
  // ひょうたん形の大風船と小風船から、糸でぶら下がる。
  fuusenkarakuri: posed({ h: "#fff3b6", y: "#f8c961", o: "#df8e51", r: "#fa7199", p: "#c7477f", w: "#ffc5de", c: "#7ef0e1", b: "#42abaf", m: "#376c80", g: "#a8a8cc", d: "#655b88" },
    { y: "#93e2a3", o: "#51ad99", r: "#a491ec", p: "#7060bd", w: "#dbcbff", b: "#8382bc" }, `
    ...kkkk.........
    ..khhyyk........
    .khyyyyok..kkk..
    .kyyyyook.kwrk..
    .kyyyook.kwwrpk.
    ..kyyok..kwrrpk.
    ...kok....krpk..
    ....k......kk...
    .....g....g.....
    ......d..g......
    .....kkgkk......
    ....kggggdk.....
    ...kdkcgcgkdk...
    ....kgbgbdkk....
    .....kkkkk......
    ................
  `, { 4: ".kyyyook.kwwrrk.", 5: "..kyyok..krrrpk.", 8: ".....g.....g....", 9: "......g...d....." }),
  // 大きな顔と箱の胴を、斜めにずれた太い蛇腹でつなぐ。腹は鏡の板。2 コマ目はひだを畳む。
  jabaramori: posed({ h: "#ffe0a0", y: "#f3a754", o: "#c4714c", r: "#814960", s: "#c9d6e8", g: "#899db9", d: "#556181", c: "#90f7df", b: "#44a7a1", m: "#315d72", w: "#eef8ff" },
    { h: "#e7e6ff", y: "#a898eb", o: "#796bc4", r: "#564775", c: "#ffe99b", b: "#d9a452", m: "#83605a" }, `
    ......kkkkkkk...
    .....khhyyyyok..
    .....kyyyyyyok..
    .....kyckyckok..
    .....kyyyyyyok..
    ......kooooork..
    .......kkkkkk...
    .....kwsssgk....
    ......kgddk.....
    ....kwsssgk.....
    ..kkkkgddkkkk...
    .khhyyyyyyyook..
    .kyybccccbyork..
    .kyybbbbbbyork..
    .kkooooooorrkk..
    ..kkkk..kkkk....
  `, { 0: "................", 1: "......kkkkkkk...", 2: ".....khhyyyyok..", 3: ".....kyyyyyyok..", 4: ".....kyckyckok..", 5: ".....kyyyyyyok..", 6: "......kooooork..", 7: ".......kkkkkk...", 8: ".....kwsssgk....", 9: "......kgddk....." }),
  // U 字磁石の形の岩。左右で赤・青に分かれ、銀色の先が磁極。下側は灰色の岩肌。
  jishakugoro: posed({ r: "#dd4b58", h: "#ff9e90", o: "#9d394e", e: "#1d2033", c: "#74e4fd", b: "#498fdb", n: "#364f8b", w: "#d8f4ff", s: "#a8a7b4", g: "#797687", d: "#50485e" },
    { r: "#dd9647", h: "#ffdb95", o: "#8b4c5d", c: "#c3a5ff", b: "#8166d6", n: "#51488e" }, `
    ................
    .kkkkk....kkkkk.
    .kwwwk....kwwwk.
    .kssgk....kssgk.
    .khrok....kcbnk.
    .khrok....kcbnk.
    .khrokkkkkkcbnk.
    .khrrrrrcbbbbnk.
    .khrrwrrbbwbbnk.
    .korrerrbbebbnk.
    .kosgrrrbbbgdnk.
    ..ksggrkkbgddk..
    ...kkooonnnkk...
    ...ksgkkkkgsk...
    ...kkkk..kkkk...
    ................
  `, { 2: ".kssgk....kssgk.", 8: ".khrrrrrbbbbbnk." }),
  // 眠たげな目の岩。腹のくぼみが砂時計の形で、砂が中央を落ちる。
  sunadokeiwa: mirrored({ l: "#655770", d: "#81708b", m: "#a58da4", s: "#c7aeb8", p: "#edd0cb", g: "#51394d", o: "#ad714d", y: "#e7ae56", h: "#ffda8c", w: "#fff1ba", e: "#96f5dc" },
    { l: "#4a6370", d: "#647e90", m: "#83a3a9", s: "#a7beb4", p: "#d7e2bd", y: "#ce93de", h: "#efd0f3", o: "#956496" }, `
    ........
    .....kkk
    ...kkpss
    ..kpssmm
    ..ksmmmm
    .kpmkemm
    .ksmmmmm
    .ksmgggg
    .kmmghyy
    .kmmmghy
    .kmmmmgy
    .kdmmmgw
    kdmmgghy
    kdmghyyy
    klddgggg
    .kkkkkkk
  `, 6),
  // 円弧に開いた扇羽と、手前の明るい青の頭。羽の先に目玉模様を並べる。
  hanehiraki: mirrored({ a: "#20625e", g: "#35a878", l: "#70d8a0", c: "#66e2d8", b: "#316aa6", n: "#254777", o: "#a8623d", y: "#efbd5e", w: "#fff0b3", x: "#141a2e" },
    { a: "#4f3f80", g: "#8856bd", l: "#d094ec", c: "#fac48e", b: "#ba6d53", n: "#824d60", y: "#91edce" }, `
    ......kk
    ...kkklg
    ..klgkcg
    .klwbgkg
    .kgaygba
    kckglgkk
    kcblgkcc
    kyagkccb
    kgagkcxc
    .kggkbcy
    .kgakbby
    ..kknbcc
    ...knbcc
    ...kknbb
    ....kkyk
    .....kkk
  `, 10),
  // 首を立てた横向きのラクダ。二つの瘤は水の入った丸い器で、光が映る。
  kobumori: posed({ g: "#88564c", m: "#b27758", s: "#d69b67", y: "#efb97c", h: "#ffdc9d", w: "#f2ffff", b: "#4a93bd", c: "#8ce2de", d: "#3d5f8c", t: "#d8776f" },
    { g: "#79547c", m: "#a16a9b", s: "#c48ab6", y: "#e5acd0", h: "#ffd4e1", b: "#66a578", c: "#b7ecc1", d: "#426d6d" }, `
    ....kk..........
    .kkkysk.........
    khhyyysk.kk..kk.
    khykyyskkwckkwck
    kyyyyyskwcbkwcbk
    ktsskyskccbkccbk
    .kkkkyskcbdkcbdk
    ...kyyyhhyhhyysk
    ...kyyyyyyyyyssk
    ...kyyyyyyyysssk
    ....kysyyyysssmk
    ....kssssssssmmk
    ....ksskkkkksmmk
    ....ksmk...ksmgk
    ....kmgk...kmmgk
    ....kkkk...kkkkk
  `, { 0: "................", 1: "....kk..........", 2: ".kkkysk..kk..kk.", 3: "khhyyyskkwckkwck", 4: "khykyyskwcbkwcbk", 5: "kyyyyyskccbkccbk", 6: "ktsskyskcbdkcbdk", 7: ".kkkyyyhhyhhyysk" }),
  // 横に流れる松の枝と、縁の張った浅鉢。下は根の小さな足。
  bonsaimori: posed({ l: "#b7e18a", g: "#70ba71", a: "#3f855e", d: "#35554f", s: "#d5a578", o: "#9d674e", t: "#694a48", r: "#cc7469", p: "#f0aa8a", e: "#fbe7a8", m: "#725073" },
    { l: "#fce18e", g: "#e2a958", a: "#b96d58", d: "#754b58", r: "#697ab3", p: "#afc7db", m: "#4a5580" }, `
    ..........kkk...
    .......kkklglkk.
    ......klglggaagk
    .....kgggaadddk.
    ......kkksookk..
    ...kk...kosk....
    .kklgkkkkstk....
    klggagakosk.....
    .kaadddkkstkkk..
    ..kkkpppppppprk.
    ....krrrrrrrrmk.
    .....kmmmmmmk...
    ....kosetosok...
    ...kosototok....
    ..kkok..ktokk...
    ...kk....kk.....
  `, { 2: "......klglggadkk", 14: "...kok..ktokk..." }),
});
