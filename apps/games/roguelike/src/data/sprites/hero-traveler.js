// 若葉の旅人（id B）の 32×32。正面は原本（art-archive/hero-remake/traveler.js）と同じ絵、ほかの向きは原本の色と高さに合わせた部品。
// 部品は右向き。奥から 結んだ髪・足・裾・上着・腕・頭・リボン の順に重ねる（後ろ姿は、結んだ髪を頭より手前に置く）。
import { cutPart, heroFrames, part } from "./hero-frames.js";

export const TRAVELER = {
  palette: { ".": null, k: "#201529", h: "#ffcb72", d: "#f49747", s: "#b4502f", b: "#6a3a2e", f: "#ffdfba", t: "#e99169", r: "#4fdcae", R: "#22987f", p: "#433147", g: "#ffdc71", G: "#c57936", w: "#46e08c", e: "#fff2cf" },
  rows: [
    ".............krrkdhhhdkk........",
    "............krrrgghhhhddkk......",
    "............kRrrggrkhhhddsk.....",
    "..........kkhddrRdrrkdhhddsk....",
    ".........khhhhddddddkkdhhdsk....",
    "........khhhhhhddddddkkdhhdsk...",
    ".......khhhhhhhdddddddkdhhdsk...",
    "......kshhhhhhhdddddddssdhddsk..",
    "......ksdhdhddsddhdhddskdhhdsk..",
    "......kssddhdssdhddhdsskdhddsk..",
    "......ksdddfdsffsdfdddsksdhdsk..",
    "......ksddfkkffffkkfddskdhdsk...",
    ".......kddfkwffffkwfddkkdhdsk...",
    ".......ksdfkwffffkwfdskkddsk....",
    "........kktfffffffftkk.kdsk.....",
    "..........ktffttfftk...ksk......",
    ".......kkkRrrrggrrrRkkk.k.......",
    "......keeGRRRrggrRRGGeek........",
    "......keeGRReeeeeeGRGeek........",
    ".....keeGRrReeeeeGRrRGeek.......",
    ".....kekkRrReeeeGeRrRkkek.......",
    ".....kkffkGGGgGGGGGGkffkk.......",
    ".....kkftkrRrrGrrrRrkftkk.......",
    ".....kGGGGGRrrrrrrRrrkkk........",
    ".....kGggGGRrrrrrrRrrrRRk.......",
    ".....kbGGGbRrrrrrrRrrrRRk.......",
    "......kkkkkpppkkpppkkkkk........",
    "..........kbbbkkbbbk............",
    "..........kbGbkkbGbk............",
    ".........kbGbbkkbbGbk...........",
    "..........kkkk..kkkk............",
    "................................",
  ],
};
/** 元絵を枠の中央へ寄せる量（右へのドット数） */
export const TRAVELER_SHIFT = 1;

/** @param {number} x @param {number} y @param {number} right @param {number} bottom 元絵の位置 */
const front = (x, y, right, bottom) => cutPart(TRAVELER.rows, { x, y, right, bottom }, TRAVELER_SHIFT);

/** 下の行ほど横へなびかせた部品。bends は下の端の行からの、右へずらす量（負なら左）
 * @param {number} x @param {number} y @param {readonly string[]} rows @param {readonly number[]} [bends] 上から順 */
const sway = (x, y, rows, bends = []) => {
  const room = 3, first = rows.length - bends.length;
  return part(x - room, y, rows.map((row, i) => ".".repeat(room + (bends[i - first] ?? 0)) + row));
};

/** 足（正面・後ろ）。歩きは片足ずつ上げ、攻撃は開く。 */
const legs = {
  rest: part(10, 27, [".kbbbkkbbbk", ".kbGbkkbGbk", "kbGbbkkbbGbk", ".kkkk..kkkk"]),
  walk0: part(10, 27, [".kbGbkkbbbk", "kbGbbkkbGbk", ".kkkkkkbbGbk", ".......kkkk"]),
  walk1: part(10, 27, [".kbbbkkbGbk", ".kbGbkkbbGbk", "kbGbbkkkkkk", ".kkkk"]),
  attack0: part(9, 27, [".kbbbkkkkbbbk", ".kbGbk..kbGbk", "kbGbbk..kbbGbk", ".kkkk....kkkk"]),
};
/** 斜めと横で使う足 */
const strideLegs = (/** @type {number} */ x) => ({
  rest: part(x, 27, [".kbbbkbbbk", ".kbGbkbGbk", ".kbbGkbbGbk", "..kkk.kkkk"]),
  walk0: part(x, 27, [".kbbbkbbbk", ".kbGbkkbGbk", ".kbbGk.kbbGbk", "..kkk...kkkk"]),
  walk1: part(x, 27, ["..kbbbbbk", "...kbbGbk", "...kbbbGbk", "....kkkkk"]),
  attack0: part(x, 27, [".kbbbkkbbbk", "kbGbk..kbGbk", "kbbGbk..kbbGbk", ".kkkk....kkkk"]),
});

const armUp = part(20, 12, [
  ".....kk.", "....kffk", "....kftk", "...keekk", "..keeek.", ".Geeek..", "GGeek...", "RGkk....", "Rk......", "Gk......", "rk......",
]);
const armDown = part(21, 16, ["kkk", "Geek", "Geek", "RGeek", "Rkkek", "kffkk", "kftkk"]);

const down = {
  sink: { idle1: 1, walk0: 1, walk1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    {
      rest: part(18, 0, [
        "dhhhdkk", ".hhhhddkk", "..khhhddsk", "...kdhhddsk", "...kkdhhdsk", "....kkdhhdsk", ".....kdhhdsk", "......sdhddsk", "......kdhhdsk",
        "......kdhddsk", "......ksdhdsk", "......kdhdsk", "......kdhdsk", "......kddsk", "......kdsk", "......ksk", ".......k",
      ]),
      walk0: part(18, 0, [
        "dhhhdkk", ".hhhhddkk", "..khhhddsk", "...kdhhddsk", "...kkdhhdsk", "....kkdhhdsk", ".....kdhhdsk", "......sdhddsk", "......kdhhdsk",
        "......kdhddsk", "......ksdhdsk", "......kkdhdsk", ".......kdhdsk", ".......kddsk", "........kdsk", "........ksk", ".........k",
      ]),
      walk1: part(18, 0, [
        "dhhhdkk", ".hhhhddkk", "..khhhddsk", "...kdhhddsk", "...kkdhhdsk", "....kkdhhdsk", ".....kdhhdsk", "......sdhddsk", "......kdhhdsk",
        "......kdhdsk", "......ksddsk", "......kddsk", "......kdsk", ".....kddsk", ".....kdsk", ".....ksk", "......k",
      ]),
      attack0: part(18, 0, [
        "dhhhdkk", ".hhhhddkk", "..khhhhddkk", "...kdhhhhddkk", "...kkddhhhdsk", "....kkddhhdsk", ".....kkddhdsk", "......kksddsk", "......k.ksdsk",
        "......k..ksk", "......k...k", "......k",
      ]),
    },
    { ...legs, grounded: true },
    { rest: front(5, 25, 25, 27), grounded: true },
    { rest: front(5, 16, 20, 25) },
    { rest: front(20, 23, 25, 25) },
    { rest: armDown, attack0: armUp },
    { rest: front(6, 0, 23, 16) },
  ],
};

const sideTail = [
  "....kkkk", "..kkhhhdk", ".ksdhhhdd", ".ksdhhdkk", "ksdhhdk", "ksdhhdk", "ksdhdk", "kddhdk", "ksdhdk", "ksdhdk", ".ksdhdk", ".ksdddk", "..ksdk", "..ksdk", "...ksk", "....k",
];
/** 斜め下と横の結んだ髪 */
const tails = (/** @type {number} */ x) => ({
  rest: sway(x, 2, sideTail),
  walk0: sway(x, 2, sideTail, [-1, -1, -2, -2, -3, -3]),
  walk1: sway(x, 2, sideTail, [1, 1, 1, 1, 2, 2, 3, 3]),
  attack0: sway(x, 2, [...sideTail.slice(0, 12), ".kssdk", "..kkk"], [-1, -1, -2, -2]),
});

const downSide = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    tails(2),
    { ...strideLegs(13), grounded: true },
    { rest: part(6, 25, ["kbGGGbrrRrrrrrRrrRRk", ".kkkkkkkkpppkpppkkk"]), grounded: true },
    { rest: part(6, 16, [
      "..kkkRrrrrrggrrR", ".keeGRRRRRrggrRG", ".keeGRrrReeeeeGR", "keeGRrrrReeeeGRr", "kekkRrrrReeeGeRr", "kkffkGGGGGgGGGG", "kkftkrrrRrrGrrR", "kGGGGGrrRrrrrrRrkkk", "kGggGGrrRrrrrrRrrRRk",
    ]) },
    { rest: armDown, attack0: armUp },
    { rest: part(7, 3, [
      "....kkhddddddkk", "...khhhhddddddkk", "..khhhhhhddddddk", ".khhhhhhhdddddddk", "kshhhhhhhdddddddsk", "ksdhdhdhddsddhddsk", "ksddhddhdsdsdhdssk",
      "kssdhdsddfdsffsddk", "ksdhddsdfkkffffkkk", ".ksddhdsfkwffffkwk", ".ksdhddsfkwffffkwk", "..kssdsktffffffftk", "...kkkkkktffttffk",
    ]) },
    { rest: part(9, 1, ["...krrk", ".kkrrrk", ".ggrrRk", ".ggRRk", ".krRk", ".krrk", "..kk"]) },
  ],
};

const side = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 20, y: 22, pose: "down" }, attack0: { x: 26, y: 14, pose: "raise" } },
  layers: [
    tails(1),
    { ...strideLegs(12), grounded: true },
    { rest: part(8, 25, ["kRrrrrrrrRrrRk", ".kkkkkpppkpppk"]), grounded: true },
    { rest: part(8, 16, [
      "...kkRrrrggk", "..kRrrrrrggk", ".kRrrrrrrrRGk", ".kRrrrrrrrGRk", ".kRrrrrrrrRRk", ".kGGGGGGGGgGk", ".kRrrrrrrRrrk", "kRrrrrrrrRrrk", "kRrrrrrrrRrrRk",
    ]) },
    { rest: part(10, 22, [".kkkkk", "kGGGGGk", "kGggGGk", "kbGGGbk", ".kkkkk"]) },
    {
      rest: part(13, 17, [".GGG", "GeeeG", "keeeek", ".keeeekk", "..kkkkffk", ".....kftk", "......kk"]),
      attack0: part(14, 13, ["..........kkk", "..........kffk", "........kkkftk", "......keeekk", ".GGkkeeeek", "Geeeeeekk", "Geeeekk", ".kkkk"]),
    },
    { rest: part(7, 3, [
      "....kkhhddddkk", "...khhhhhddddkk", "..khhhhhhhddddk", ".khhhhhhhhdddddk", "kshhhhhhhhhddddsk", "ksdhhdhdhhdhddhsk", "ksdhddhdhddhdsdsk",
      "kssdhdhddhddsdfsk", "ksdhddhdsdhdfkkfk", ".ksddhdsdhdffkwfk", ".ksdhddsddsffkwfk", "..kssdsdsktffffk", "....kkkkkktfftk",
    ]) },
    { rest: part(8, 1, ["...krrk", ".kkrrrk", ".ggrrRk", ".ggRRk", ".krRk", ".krrk", "..kk"]) },
  ],
};

const backTail = [
  ".kdhhdk", "kdhhhddk", "kdhhhdsk", "kdhhdhsk", "kdhdhdsk", "kdhhdhsk", "kshdhdsk", "kdhhddsk", "kshdhdsk", ".kdhdsk", ".kdhdsk", ".kshdsk", "..kdsk", "..kdsk", "...kk",
];
const backHead = part(7, 3, [
  "....kkhhdddddkk", "...khhhhhdddddkk", "..khhhhhhddddddk", ".khhhhhhhdddddddk", "kshhhhhhhdddddddsk", "ksdhhdhhdhddhdddsk", "ksdhdhhdhddhddhdsk",
  "ksdhdhdhhdhddhdssk", "kssdhdhdhddhdsddsk", ".ksdhdsdhddsddssk", ".kssddsdhdsdsdssk", "..kkssdsdsdssskk", "....kkkkkkkkkk",
]);
const backVest = [
  "..kkkRrrrrrrrrRk", ".keeGRGrrrrrrrRG", ".keeGRrGGrrrrrRG", "keeGRrrrGGrrrrrR", "kekkRrrrrrrGGrrR", "kkffkGGGGGGGGGG", "kkftkrRrrrrrrRr",
];

const upSide = {
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    { ...strideLegs(10), grounded: true },
    { rest: part(6, 25, ["kRRrrrRrrrrrbGGGbRRk", ".kkkkkpppkpppkkkkkk"]), grounded: true },
    { rest: part(6, 16, [...backVest, ".kkkrrRrrrrrGGGGGkk", "kRRrrrRrrrrrGGggGRRk"]) },
    { rest: armDown, attack0: armUp },
    { rest: backHead },
    {
      rest: sway(9, 6, backTail, [-1, -1, -1, -1, -1]),
      walk0: sway(9, 6, backTail, [-1, -1, -1, -2, -2, -3, -3, -3]),
      walk1: sway(9, 6, backTail, [0, 0, 1, 1, 1]),
      attack0: sway(9, 6, backTail, [-1, -1, -2, -2, -2, -3]),
    },
    { rest: part(8, 1, ["......kkk", ".kkk.krrrk", "krrkggrrRk", ".krRggRRk", "..kkggkk"]) },
  ],
};

const up = {
  sink: { idle1: 1, walk0: 1, walk1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    { ...legs, grounded: true },
    { rest: part(6, 25, ["kRRrrrRrrrrrrRbGGGbk", ".kkkkkpppkkpppkkkkk"]), grounded: true },
    { rest: part(6, 16, [...backVest, ".kkkrrRrrrrrrRGGGGGk", "kRRrrrRrrrrrrRGGggGk"]) },
    { rest: armDown, attack0: armUp },
    { rest: backHead },
    {
      rest: sway(12, 6, backTail),
      walk0: sway(12, 6, backTail, [-1, -1, -1, -2, -2, -2, -3, -3]),
      walk1: sway(12, 6, backTail, [1, 1, 1, 2, 2, 2, 3, 3]),
      attack0: sway(12, 6, backTail, [-1, -1, -1, -2, -2]),
    },
    { rest: part(10, 1, [".kkk....kkk", "krrrk..krrrk", "krrrrggrrrRk", ".kRrrggrrRk", "..kkkggkkk"]) },
  ],
};

/** 1 コマの絵と手の位置 */
export const travelerFrame = heroFrames(TRAVELER.palette, { down, downSide, side, upSide, up });
