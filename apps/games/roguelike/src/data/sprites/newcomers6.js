// 今までにない形の 10 種の絵（GD 175 章）。左右対称にせず、16 マスの全面を描く。2 コマ目は替わる行だけを書く。
import { posed } from "./mirror.js";

/** 種族 id → 絵 @type {Readonly<Record<string, import("./index.js").MonsterSprite>>} */
export const NEWCOMER6_SPRITES = Object.freeze({
  suminagashi: posed({ i: "#1c1c2c", r: "#c8d4f0", e: "#ff4858" }, { i: "#4c1420", r: "#ffd890", e: "#68f0ff" }, `
    ................
    ..r.............
    .rir.rr.........
    .riirir.......rr
    riiiiiir.....rir
    rieiiiirrr..rir.
    riiiiiiiiirrrir.
    .rrriiiiiiiiir..
    ...riiiiiiiiir..
    ...riiiiiiiiir..
    ..riirrrrriiir..
    .riir.....riir..
    rir........rir..
    rr....r.....rir.
    ..r..........rr.
    ................
  `, {
    3: ".riirir.........",
    4: "riiiiiir.....rrr",
    5: "rieiiiirrr.rriir",
    10: "...riirrrriiir..",
    11: "....riir.riir...",
    12: "...riir.riir....",
    13: "...rir..rir...r.",
    14: "....r....r......",
  }),
  hoshitsunagi: posed({ w: "#f4f8ff", l: "#6c8cf0", y: "#ffe070", r: "#ff6860" }, { w: "#fff4e0", l: "#e070c0", y: "#80ffd0", r: "#70a0ff" }, `
    ..........rr....
    ........llrrl...
    .......w.....l..
    ..............l.
    .............ww.
    ww...........ww.
    wwl..........l..
    ..l....ww...l...
    ...l..lwwl.l....
    ....yy....ww....
    ....yyllllww....
    ...l..l..l.l....
    ..l...l..l..l...
    wwl..w....w..w..
    ww..............
    ................
  `, {
    0: ".........rr.....",
    1: "........lrrll...",
    4: ".............yy.",
    5: "yy...........yy.",
    6: "yyl..........l..",
    7: "..l....yy...l...",
    8: "...l..lyyl.l....",
    13: "yyl..y....y..y..",
    14: "yy..............",
  }),
  oriduru: posed({ p: "#f8f4ff", q: "#b0b8e8", r: "#f05060" }, { p: "#ffe0c0", q: "#e08868", r: "#4878d0" }, `
    ............k...
    ...........kpk..
    ..........kppk..
    .........kpppk..
    ..kk....kpppqk..
    .kppk..kpppqqk..
    rrkppk.kppqqqk..
    ...kppkppqqqk...
    ....kppkpqqqkkk.
    .....kppkqqkqqk.
    .....kqppkkqqk..
    ......kqppqqqk..
    .......kqqqqk...
    ........kkkk....
    ................
    ................
  `, {
    0: "................",
    1: "................",
    2: "............kk..",
    3: "..........kkppk.",
    4: "..kk....kkpppqk.",
    5: ".kppk..kpppqqk..",
  }),
  nagaashi: posed({ b: "#7088a8", B: "#485c7c", y: "#f0c050", w: "#ffffff", l: "#e8a878", f: "#a8b8d0" }, { b: "#e898a8", B: "#b06078", l: "#90c8a0", f: "#d8c0e0" }, `
    .....kkkk.......
    ...kkbbbbk......
    .yykwkbbbbk.....
    yyykkkbbbbbkk...
    ...kbbbbbbbbBk..
    ....kBbbbbBBk...
    .....kkkBkkk....
    ......l..l......
    ......l..l......
    .....l...l......
    .....l....l.....
    .....l....l.....
    ....l.....l.....
    ....l......l....
    f..lll.f..lll..f
    ..fff....fffff..
  `, {
    9: ".......ll.......",
    10: "......l..l......",
    11: "......l..l......",
    12: ".....l....l.....",
    13: ".....l....l.....",
    14: "f...lll..lll...f",
    15: ".ffff....fff.ff.",
  }),
  mitsugomame: posed({ c: "#ffb848", p: "#f07890", P: "#b84c68", g: "#80c858", G: "#4c8c38", w: "#ffffff" }, { c: "#f0f0f8", p: "#70b8f0", P: "#4078b8", g: "#b088e0", G: "#7450a8" }, `
    ..........kkk...
    .........kcck...
    .........kckck..
    ........kkkkkk..
    ......kkppppk...
    .....kpppppppk..
    .....kpkppkppk..
    .....kppppppPk..
    ......kPPPPPk...
    ...kkkkkkkkkk...
    ..kggggggggggk..
    .kgggggggggggGk.
    .kggkwggkwgggGk.
    .kggkkggkkgggGk.
    .kGggggkgggGGGk.
    ..kkkkkkkkkkkk..
  `, {
    0: "......kkk.......",
    1: "......kcck......",
    2: ".....kckck......",
    3: ".....kkkkkkk....",
    4: ".....kkppppk....",
    5: "....kpppppppk...",
    6: "....kpkppkppk...",
    7: "....kppppppPk...",
  }),
  nukegaku: posed({ y: "#f0c048", Y: "#a87820", c: "#304060", h: "#503028", f: "#f8dcc8", r: "#b83858" }, { y: "#c8d0e0", Y: "#7880a0", c: "#503058", h: "#e8c868", r: "#3888a0" }, `
    kkkkkkkkkkkk....
    kyyyyyyyyyyk....
    kykkkkkkkkyk....
    kykcchhhckyk....
    kykchhhhhkkk....
    kykchhffffhk....
    kykchhfkfkfk....
    kykcchffffrk....
    kykcckkffkkkk...
    kykccrrrrrrrrk..
    kykcrrrrrkkkrrk.
    kykcrrrrrkykkrrk
    kykkrrrrkkyk.kfk
    kyyykkkkyyyk.kff
    kYYYYYYYYYYk..k.
    kkkkkkkkkkkk....
  `, {
    8: "kykcckkffkkk.kk.",
    9: "kykccrrrrrrkkffk",
    10: "kykcrrrrrrrrrrk.",
    11: "kykcrrrrrkykkk..",
    12: "kykkrrrrkkyk....",
    13: "kyyykkkkyyyk....",
    14: "kYYYYYYYYYYk....",
  }),
  tokeiro: posed({ g: "#58c890", G: "#308060", w: "#fff8d0", r: "#ff6880", b: "#80583c" }, { g: "#f09848", G: "#b05c28", r: "#70d0ff", b: "#586078" }, `
    ................
    ..........kkkk..
    .........kggggk.
    ........kggwwggk
    .....k.kgggwkggk
    ..g.g.gkggggggkk
    .g.g.gggggggGkrr
    g.....g.ggggGk..
    .g.gg..g.gggGk..
    g.g..g.g.gGGk...
    g..gg.g.kgkkgk..
    .g....g.kgk.kgk.
    ..gggg..kkk.kkk.
    bbbbbbbbbbbbbbbb
    .bb.bbb.bbb..bb.
    ................
  `, {
    3: "........kggwwggk",
    4: ".......kgggkwggk",
    5: "...g.g.kggggggk.",
    6: "..g.g.g.ggggGk..",
    7: ".g...g.g.gggGk..",
    8: "g..g..g.ggggGk..",
    9: ".g.g.g..g.GGk...",
    11: "g....g..kgk.kgk.",
  }),
  zuregami: posed({ c: "#30f0f0", p: "#ff48b0", w: "#e8ecff" }, { c: "#f8f048", p: "#50ff70", w: "#f8e8ff" }, `
    ....kkkkkkkk....
    ..cckwwwwwwkpp..
    ..cckwwwwwwkpp..
    kkkkkkkkkkk.....
    kwwkkwwkkwk.p...
    kwwkkwwkkwkpp...
    ....ckkkkkkkkkkk
    ....ckwwwwwwwwwk
    ..kkkkkkkwwkkkkk
    ..kwwkwwkwwkp...
    ..kkkkkkkkkkp...
    .c....kwwwwwwk..
    cc....kwwwwwwkpp
    ......kkkkkkkk..
    ...ccc...pp.....
    .....p......c...
  `, {
    0: "..kkkkkkkk......",
    1: "cckwwwwwwkpp....",
    2: "cckwwwwwwkpp....",
    3: "...kkkkkkkkkkk..",
    4: "p..kwwkkwwkkwkc.",
    5: ".p.kwwkkwwkkwkcc",
    11: "...kwwwwwwk..p..",
    12: ".cckwwwwwwkpp...",
    13: "...kkkkkkkk.....",
    14: ".......ccc...pp.",
  }),
  obinaga: posed({ b: "#3070e8", y: "#ffe048", w: "#ffffff" }, { b: "#28283c", y: "#58e8c8" }, `
    .........kkkkk..
    ........kbbbbbk.
    .......kbbwkbbbk
    .......kbbkkbbk.
    .......kbbbbkk..
    ......kyybbk....
    .....kyybbbk....
    ....kyybbbk.....
    ....kybbbbk.....
    ....kkybbbbkk...
    ......kkybbbbk..
    ........kybbbk..
    .kkkkkkkkybbbk..
    kbbbbbbbbbbbk...
    kkyyyyyyyyykk...
    ..kkkkkkkkk.....
  `, {
    5: ".......kyybk....",
    6: "......kyybbk....",
    7: ".....kyybbk.....",
    8: "....kyybbbk.....",
    12: "..kkkkkkkybbbk..",
    13: ".kbbbbbbbbbbk...",
    14: "kbkyyyyyyyykk...",
    15: "kk.kkkkkkkk.....",
  }),
  kageasobi: posed({ i: "#18142a", r: "#b098f0", e: "#ffe860", p: "#a83050" }, { i: "#102820", r: "#78e8a8", e: "#ff7088", p: "#d0a040" }, `
    ......rr..rr....
    .....riir.rir...
    .....riir.rir...
    .....riiririr...
    ...rrriiiiiiir..
    .rriiiiiiiiiir..
    riiiiieiiiiiir..
    riiiiiiiiiiiir..
    .rrrrriiiiiiir..
    ..rrrrrriiiiir..
    .riiiiiiiiiir...
    ..rrrrrriiiir...
    .......riiiir...
    ......rpppppr...
    .....rppppppr...
    ......rrrrrr....
  `, {
    0: "................",
    1: ".....rrr..rr....",
    2: ".....riirriir...",
    8: ".rrrrrrrriiiir..",
    9: ".riiiiiiiiiiir..",
    10: "..rrrrrriiiir...",
    11: ".......riiiir...",
  }),
});
