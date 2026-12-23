// 銀髪の剣士（id A）の 32×32。正面は原本（art-archive/hero-remake/swordsman.js）と同じ絵、ほかの向きは原本の色と高さに合わせた部品。
// 部品は右向き。奥から 束ねた髪・足・裾・上着・腕・頭 の順に重ねる（後ろ姿は、束ねた髪を手前に置く）。
import { cutPart, heroFrames, part } from "./hero-frames.js";

export const SWORDSMAN = {
  palette: { ".": null, k: "#17162a", h: "#fcffff", d: "#cedefa", s: "#859acd", b: "#495784", f: "#ffdeb8", t: "#e89a69", r: "#de4238", R: "#8c1f39", c: "#4470c4", C: "#2a3a78", p: "#34304b", g: "#ffc459", w: "#3fc4ff" },
  rows: [
    "................................",
    "................................",
    "................kk..............",
    "............kkkkhhk.............",
    "..........kkhhhdddkk............",
    ".........khhhhhdddddk...........",
    "........kdhhhhhddddddk..........",
    "........kdhhhhhddddddk..........",
    ".......kshdhhhdhhdhhdsk.........",
    ".......kdhsdhdshdhsdhsk.........",
    ".......khddsfhdffhsddhk.........",
    ".......khdkkkffffkkkdhk.........",
    ".......kdsfwkffffkwfsdk.........",
    ".......khdfwkffffkwfdhk.........",
    "......kkhdtfffffffftdhk.........",
    "....kkdhcCktffttfftkCck.........",
    "...kdhhkccCrrRRRRrrCcck.........",
    "..kdhdkcccccCppCcccCCcck........",
    "..khhskccCccgppppgccCcck........",
    ".kdhdkccCCcccppppcccCCcck.......",
    ".kdhskckkcccgppppgccckkck.......",
    ".kdhdkkffkcccppppccckffkk.......",
    ".khdskkftkRrrrggrrrRkftkk.......",
    ".kdhk.kkkcccrpppprccckkk........",
    "..kdskCCccccrpppprccccCCk.......",
    "..kskkCcccccrpppprcccccCk.......",
    "...kkCcccccppppppppcccccCk......",
    "....kCcccccpppkkpppcccccCk......",
    ".....kkkkkkpbpkkpbpkkkkkk.......",
    ".........kpbppkkppbpk...........",
    "..........kkkk..kkkk............",
    "................................",
  ],
};
/** 元絵を枠の中央へ寄せる量（右へのドット数） */
export const SWORDSMAN_SHIFT = 1;

/** @param {number} x @param {number} y @param {number} right @param {number} bottom 元絵の位置 */
const front = (x, y, right, bottom) => cutPart(SWORDSMAN.rows, { x, y, right, bottom }, SWORDSMAN_SHIFT);

/** 足（正面・後ろ）。歩きは片足ずつ上げ、攻撃は開く。 */
const legs = {
  rest: part(10, 28, ["..pbpkkpbp", "kpbppkkppbpk", ".kkkk..kkkk"]),
  walk0: part(10, 27, ["..pbpk", ".kpbpkkpbp", ".kkkkkkppbpk", ".......kkkk"]),
  walk1: part(10, 27, [".......kpbp", "...pbpkkpbpk", "kpbppkkkkkk", ".kkkk"]),
  attack0: part(9, 28, ["..pbpk..kpbp", "kpbppk..kppbpk", ".kkkk....kkkk"]),
};
/** 斜めと横で使う足 */
const strideLegs = (/** @type {number} */ x) => ({
  rest: part(x, 28, [".kpbpkpbpk", ".kpbppkpbppk", "..kkkk.kkkk"]),
  walk0: part(x, 27, ["..kpppkpppk", ".kpbpk.kpbpk", ".kpbpk..kpbppk", "..kkk....kkkk"]),
  walk1: part(x, 27, ["...kppppk", "...kpbppk", "...kpbbppk", "....kkkkk"]),
  attack0: part(x, 27, [".kpppkkpppk", "kpbpk..kpbpk", "kpbppk..kpbppk", ".kkkk....kkkk"]),
});

const armUp = part(20, 12, [
  ".....kk.", "....kffk", "....kftk", "...kkkkk", "..kccCk.", ".kccCk..", "kccCk...", "kcCk....", ".kk.....",
]);

const down = {
  sink: { idle1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    {
      rest: part(2, 14, [".....k..", "...kkdk.", "..kdhhk.", ".kdhdk..", ".khhsk..", "kdhdk...", "kdhsk...", "kdhdk...", "khdsk...", "kdhk....", ".kdsk...", ".ksk....", "..k....."]),
      walk0: part(1, 14, ["......k..", "....kkdk.", "...kdhhk.", "..kdhdk..", ".kdhhsk..", ".khhdk...", "kdhhsk...", "kdhdk....", "khdsk....", "kdhk.....", "kdsk.....", ".kk......"]),
      walk1: part(2, 14, [".....k...", "...kkdk..", "..kdhhk..", ".kdhdk...", ".khhsk...", ".kdhdk...", ".kdhsk...", ".kdhdk...", "..khdsk..", "..kdhdk..", "...kdsk..", "....ksk..", ".....k..."]),
    },
    { ...legs, grounded: true },
    { rest: part(5, 24, [".kCCccccrpppprccccCCk", ".kCcccccrpppprcccccCk", "kCcccccppppppppcccccCk", "kCcccccpppkkpppcccccCk", ".kkkkkk........kkkkkk"]), grounded: true },
    { rest: part(6, 15, [
      "..hcCk", "..kccCrrRRRRrrC", ".kcccccCppCcccCk", ".kccCccgppppgcck", "kccCCcccppppccck", "kckkcccgppppgcck",
      "kkffkcccppppccck", "kkftkRrrrggrrrRk", ".kkkcccrpppprccck",
    ]) },
    { rest: front(19, 15, 25, 24), attack0: armUp },
    { rest: front(7, 2, 23, 15) },
    { rest: part(10, 15, [".ktffttfftk"]) },
  ],
};

const downSide = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    {
      rest: part(3, 15, ["....kkk", "..kkdhk", ".kdhhdk", ".khhdk", "kdhdsk", "kdhsk", "kdhdk", "khdsk", "kdhk", ".kdsk", ".ksk", "..k"]),
      walk0: part(1, 14, ["......kkk", "....kkdhk", "..kkhhhdk", ".kdhhdkk", ".khhdsk", "kdhhdk", "kdhdk", "kdhsk", "khdk", "kdsk", ".kk"]),
      walk1: part(3, 15, ["....kkk", "..kkdhk", ".kdhhdk", ".khhdk", ".kdhdk", ".kdhsk", ".kdhdk", "..khdsk", "..kdhk", "...kdsk", "...ksk", "....k"]),
    },
    { ...strideLegs(13), grounded: true },
    { rest: part(5, 24, [".kCcccccccrpppprcccCk", ".kCcccccccrpppprccccCk", "kCccccccccppppppccccCk", "kCccccccccpppkpppcccCk", ".kkkkkkkkk........kkkk"]), grounded: true },
    { rest: part(6, 15, [
      "..kcCCk.......kCk", "..kcccCrrRRRRrrCk", ".kcccccccCppCcccCk", ".kcccCcccgppppgcck", "kccCCccccCppppccck", "kckkcccccgppppgcck",
      "kkffkccccCppppccck", "kkftkRrrrrrggrrrRk", ".kkkcccccrpppprcck",
    ]) },
    { rest: part(20, 17, ["cCcck", "gCcck", "cCCcck", "gkkkck", "ckffkk", "Rkftkk", "ckkk"]), attack0: armUp },
    { rest: part(8, 2, [
      ".........kk", ".....kkkkhhk", "...kkhhhdddkk", "..khhhhhdddddk", ".kdhhhhhddddddk", ".kdhhhhhhdddddk", "kshdhhhhdhhdhhdk", "kdhhdhdshdhsdhdk",
      "khdhdsdhdffhsdhk", "khdhdkkkffffkkkk", "kdhdsfwkffffkwfk", "khdhdfwkffffkwfk", "kksdhdtffffffftk", ".kksskktffttffk",
    ]) },
  ],
};

const sideTailBlown = part(2, 13, [".......kk", "......kRrk", "....kkhdk", "...khhhdk", "..khhhdk", ".kdhhdk", ".khhdsk", "kdhdsk", "kdhdk", "khdk", "kdsk", ".kk"]);
const side = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 20, y: 22, pose: "down" }, attack0: { x: 26, y: 14, pose: "raise" } },
  layers: [
    { ...strideLegs(12), grounded: true },
    { rest: part(6, 24, [".kCccccccccrpppk", ".kCccccccccrpppk", "kCcccccccccppppk", "kCcccccccccppppk", ".kkkkkkkkkk"]), grounded: true },
    { rest: part(8, 15, [
      ".kCcck", ".kccCrrRRrrk", "kccccccccCppk", "kccccccccgppk", "kCcccccccCppk", "kCcccccccgppk", "kCcccccccCppk", "kRrrrrrrrrggk", "kccccccccrpppk",
    ]) },
    {
      rest: part(13, 17, [".CCC", "CcccC", "CcccCC", ".CcccCCk", "..CCCkffk", "....kkftk", ".....kkk"]),
      attack0: part(14, 13, ["..........kkk", "..........kffk", "........kkkftk", "......kkccCkk", "..CCCccccCk", ".CcccccCkk", ".CcccCkk", "..CCCk"]),
    },
    { rest: part(8, 2, [
      ".......kk", "....kkkhhkkk", "..kkhhhhhdddkk", ".khhhhhhhhddddk", ".kdhhhhhhhhdddk", ".kdhhhhhhhhddddk", "kshdhhhhhdhhdhdk", "kdhdhhdhhdhsdhdk",
      "khhdhdhhdsdfhdfk", "khdhdhhdhdfkkkfk", "ksdhhdhdsdffkwfk", "kdsdhdhsdfffkwfk", "kksdhdsdktfffftk", ".kkssdktttffftk", "...kk....kkkkk",
    ]) },
    {
      rest: part(5, 13, ["....kk", "...kRrk", "..khdk", ".khhdk", ".khdhk", "khhdsk", "khdhdk", "kdhhsk", "khhdk", "khdsk", "kdhk", ".kdk", ".ksk", "..k"]),
      walk0: sideTailBlown,
      walk1: part(4, 13, [".....kk", "....kRrk", "...khdk", "..khhdk", ".khhhk", ".khhdk", "kdhdsk", "kdhdk", "khhsk", "kdhdk", "khdk", "kdsk", ".kk"]),
      attack0: sideTailBlown,
    },
  ],
};

const upSide = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    { ...strideLegs(10), grounded: true },
    { rest: part(5, 24, [".kCccccCCcccccccccCk", ".kCccccCCccccccccccCk", "kCcccccCkcccccccccccCk", "kCcccccCkcccccccccccCk", ".kkkkkkkkkkkkkkkkkkkk"]), grounded: true },
    { rest: part(20, 17, ["cck", "cCck", "cCcck", "kkkck", ".kffk", ".kftk", "..kk"]), attack0: armUp },
    { rest: part(6, 15, [
      "..kcCCccccccCCck", "..kccCCCCCCCCCck", ".kcccccccccccccck", ".kcCcccccccccccck", "kccCCccccccccccCk", "kckkcccccccccccck",
      "kkffkcccccccccck", "kkftkRrrrrrrrrRk", ".kkkcccccccccccck",
    ]) },
    { rest: part(8, 2, [
      "........kk", ".....kkkhhkk", "...kkhhhhdddkk", "..khhhhhhddddk", ".kdhhhhhhddddsk", ".kdhhhhhhdddddk", "kdhhdhhhhddhddsk", "kdhdhhdhhdhddhsk",
      "khhdhdhhdhdhddsk", "kdhdhhdhdhddhdsk", "ksdhdhdhdhdsddsk", "kdsdhdhdhdsddsbk", "kksddhdhdsddssk", ".kkssdhdssssbk", "...kkkkkkkkkk",
    ]) },
    {
      rest: part(10, 14, ["..kkkk", ".kRrrk", ".kshhk", "kdhhdk", "khhdhk", "khdhdk", "kdhhsk", "khhdk", "khdsk", "kdhk", "kdsk", ".kk"]),
      walk0: part(8, 14, ["....kkkk", "...kRrrk", "...kshhk", "..kdhhdk", ".kdhhdk", ".khdhdk", "kdhhsk", "khhdk", "khdsk", "kdsk", ".kk"]),
      walk1: part(10, 14, ["..kkkk", ".kRrrk", ".kshhk", ".kdhhdk", ".khhdhk", ".khdhdk", ".kdhhsk", "..khhdk", "..khdsk", "..kdhk", "...kdk", "....k"]),
    },
  ],
};

const up = {
  sink: { idle1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    { ...legs, grounded: true },
    { rest: part(5, 24, [".kCCcccccCCccccccCCk", ".kCcccccccCCcccccccCk", "kCccccccccCCccccccccCk", "kCccccccccCCccccccccCk", ".kkkkkkkkkkkkkkkkkkkk"]), grounded: true },
    { rest: part(6, 15, [
      "..kcCCccccccccCCck", "..kccCCCCCCCCCCcck", ".kccccccccccccccc", ".kccCccccccccccCc", "kccCCcccccccccccC", "kckkcccccccccccck",
      "kkffkcccccccccck", "kkftkRrrrrrrrrRk", ".kkkcccccccccccck",
    ]) },
    { rest: part(21, 17, ["ccck", "Ccck", "CCcck", "kkkck", "kffkk", "kftkk", ".kkk"]), attack0: armUp },
    { rest: part(8, 2, [
      ".....kk", "....khhkkkk", "...kkhhhdddkk", "..khhhhhhddddk", ".kdhhhhhhdddddk", ".kdhhhhhhdddddk", "kdhhdhhhhddhddsk", "kdhdhhdhhddhddsk",
      "khhdhhdhdhdddhdk", "kdhhdhdhhdsdhddk", "ksdhhdhdhdhdsdsk", "kdsdhhdhhdsdhdsk", "kksddhdhddsddskk", ".kkssdhhddssskk", "...kkkkkkkkkk",
    ]) },
    {
      rest: part(13, 14, [".kkkk", "kRrrRk", "kshhdk", "khhhdk", "khhdhk", "khdhdk", "kdhhdk", "khhdsk", "khdhsk", "kdhdk", ".khdk", ".kdsk", "..kk"]),
      walk0: part(12, 14, ["..kkkk", ".kRrrRk", ".kshhdk", ".khhhdk", ".khhdhk", "khhdhk", "kdhhdk", "khhdsk", "khdsk", "kdhdk", "khdk", "kdsk", ".kk"]),
      walk1: part(13, 14, [".kkkk", "kRrrRk", "kshhdk", "khhhdk", "khhdhk", ".khdhdk", ".kdhhdk", ".khhdsk", "..khdsk", "..kdhdk", "...khdk", "...kdsk", "....kk"]),
    },
  ],
};

/** 1 コマの絵と手の位置 */
export const swordsmanFrame = heroFrames(SWORDSMAN.palette, { down, downSide, side, upSide, up });
