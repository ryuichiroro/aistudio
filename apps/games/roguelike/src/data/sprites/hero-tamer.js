// 緋色の魔物使い（id C、仮名）の 32×32。正面は原本（art-archive/hero-remake/tamer.js）と同じ絵、ほかの向きは原本の色と高さに合わせた部品。
// 部品は右向き。奥から 足・外套・胴・武器を持つ側の翼・頭巾 の順に重ねる。後ろ姿には、頭巾の目（e）と顔を描かない。
import { cutPart, heroFrames, part } from "./hero-frames.js";

export const TAMER = {
  palette: { ".": null, k: "#1f1712", m: "#dd3a34", l: "#ff7a5e", n: "#a02232", v: "#5e1626", e: "#fff4d8", E: "#dcc290", a: "#5a3a2a", A: "#8a5c3e", f: "#ffe2c0", t: "#e39a72", w: "#ffc94f", o: "#4a2a2a", c: "#f2e8d5", C: "#b9a68a", q: "#c98a2e" },
  rows: [
    "....kmmk..............kmmk......",
    "....kmmmkk.kkkkkkkk.kkmmmk......",
    ".....kmmmmkmmmmmmmmkmmmmk.......",
    ".....klmmeeeemnnmeeeemmlk.......",
    "......kkeeekeemmeeekeekk........",
    "......kmeekkeevveekkeemk........",
    "......kmeekkeevveekkeemk........",
    ".....knmmeeeemvvmeeeemmnk.......",
    ".....knmmmmmmmvvmmmmmmmnk.......",
    ".....knmmmmaAAvvAAammmmnk.......",
    ".....knmmaafaaffaafaammnk.......",
    ".....knmmaakkffffkkaammnk.......",
    "......kmatfkwffffkwftamk........",
    "......kmaffkwffffkwffamk........",
    "......kAaatfffffffttaAak........",
    "......kaAmatffttfftamaAk........",
    "......kAameEeeEEeeEemAak........",
    "......kaAnnEeeEEeeEnnaAk........",
    ".....kmwwmmCccccccCmmwwmk.......",
    "....knmnnmnCccccccCnmnnmnk......",
    "...klmmkkmlCccccccClmkkmmlk.....",
    "..knnmkffknqqqqqqqqnkffkmnnk....",
    "..kmmlkftkmqqwqqwqqmkftklmmk....",
    "..knvnnkknvCccccccCvnkknnvnk....",
    "...kkkvnnvnCccccccCnvnnvkkk.....",
    "......knkvnCccccccCnvknk........",
    ".......kknvaaakkaaavnkk.........",
    ".........kkaAakkaAakk...........",
    "..........koookkoook............",
    ".........kooookkooook...........",
    "..........kkkk..kkkk............",
    "................................",
  ],
};
/** 元絵を枠の中央へ寄せる量（右へのドット数） */
export const TAMER_SHIFT = 1;

/** @typedef {import("./hero-frames.js").Part} Part */
/** @param {number} x @param {number} y @param {number} right @param {number} bottom 元絵の位置 */
const front = (x, y, right, bottom) => cutPart(TAMER.rows, { x, y, right, bottom }, TAMER_SHIFT);
/** 左右を入れ替えた行 @param {string} row */
const turned = (row) => [...row].reverse().join("");
/** 左半分から左右対称の行を作る @param {readonly string[]} halves */
const both = (halves) => halves.map(row => row + turned(row));
/** 枠の中央で左右反転した部品 @param {Part} from @returns {Part} */
const mirrored = ({ x, y, rows }) => {
  const width = Math.max(...rows.map(row => row.length));
  return part(32 - x - width, y, rows.map(row => turned(row.padEnd(width, "."))));
};
/** 上の行はそのままで、下の行だけ差し替えた部品（外套の裾の揺れ） @param {Part} from @param {readonly string[]} hem */
const withHem = ({ x, y, rows }, hem) => part(x, y, [...rows.slice(0, rows.length - hem.length), ...hem]);
const NONE = part(0, 0, []);

/** 足（正面・後ろ）。歩きは片足ずつ上げ、攻撃は開く。 */
const legs = {
  rest: front(9, 27, 21, 31),
  walk0: part(10, 27, [".koookkaAak", "kooookkoook", ".kkkkkkooook", ".......kkkk"]),
  walk1: part(10, 27, [".kaAakkoook", ".koookkooook", "kooookkkkkk", ".kkkk"]),
  attack0: part(9, 27, [".kaAakkkkaAak", ".koook..koook", "kooook..kooook", ".kkkk....kkkk"]),
};
/** 斜めと横で使う足 */
const strideLegs = (/** @type {number} */ x) => ({
  rest: part(x, 27, [".kaAakaAak", ".koookoook", ".koookooook", "..kkk.kkkk"]),
  walk0: part(x, 27, [".kaAakaAak", ".koookkoook", ".koook.kooook", "..kkk...kkkk"]),
  walk1: part(x, 27, ["..kaaAaak", "...kooook", "...koooook", "....kkkkk"]),
  attack0: part(x, 27, [".kaAakkaAak", "koook..koook", "kooook..kooook", ".kkkk....kkkk"]),
});

/** 正面の左の翼。rest は原本のまま。out は裾が外へ、in は内へ揺れたところ */
const wing = front(2, 18, 11, 26);
const wingOut = part(2, 18, [...wing.rows.slice(0, 5).map(row => "." + row), "knvnnnkknv", ".kkkvnnnvn", "....knnkvn"]);
const wingIn = withHem(wing, [".knvnkknv", "..kkvnnvn", ".....kkvn"]);
/** 武器を持つ手と一緒に上がった翼。羽は腕の下に垂れる */
const wingUp = part(20, 12, [
  ".....kk", "....kffk", "....kftkk", "...kkkkmk", "..kwwmmmnk", ".klmmmmmnk", "klmmmmnmvk", "mmmnmmvnk", "mnmvnmmmnk", "mvnmmnmmvk", "nmmnmvnnk", "mnmvnmnvk", "nvnkvnkk", "vnkkkvk", "kk..kk",
]);

/** 武器を握ったこぶし。赤い外套の中でも、持ち手の両側に肌の色を見せる。手の位置からの相対で置く @param {number} x @param {number} y */
const fist = (x, y) => part(x - 3, y - 3, [".kkk", "kfffk", "kffffk", ".kffffk", "..kfftk", "...kttk", "....kk"]);
/** 振り上げたこぶし @param {number} x @param {number} y */
const fistUp = (x, y) => part(x - 4, y - 2, [".kkkkkk", "kffffffk", "kffffffk", "kffffftk", "kttttttk", ".kkkkkk"]);
const grip = { rest: fist(23, 22), attack0: fistUp(26, 13) };
/** 元絵（選択画面の絵）の手の位置に重ねるこぶし */
export const TAMER_GRIP = fist(22, 22);

const down = {
  grip,
  sink: { idle1: 1, walk0: 1, walk1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    { ...legs, grounded: true },
    { rest: front(7, 26, 23, 27), grounded: true },
    { rest: wing, walk0: wingOut, walk1: wingIn },
    { rest: mirrored(wing), walk0: mirrored(wingIn), walk1: mirrored(wingOut), attack0: wingUp },
    { rest: front(10, 16, 20, 26) },
    { rest: front(4, 0, 26, 18) },
  ],
};

const nearWing = part(4, 18, [
  "...klwwmmmn", "..knmnnmmmn", ".klmmmmmmmn", "knnmkffkmmn", "kmmlkftkmnn", "knvnnkknmnv", ".kkkvnnvnvn", "....kkvkknv",
]);
const downSide = {
  grip,
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    { ...strideLegs(12), grounded: true },
    { rest: part(10, 26, ["kknvaaakaaavk"]), grounded: true },
    { rest: mirrored(wing), walk0: mirrored(wingIn), walk1: mirrored(wingOut), attack0: wingUp },
    { rest: part(13, 16, ["eEeeEEeeE", "EeeEeeEee", "nCcccccCm", "nCcccccCn", "lCcccccCl", "nqqqqqqqn", "mqqwqqwqm", "vCcccccCv", "nCcccccCn", "nCcccccCn"]) },
    {
      rest: nearWing,
      walk0: part(3, 18, [...nearWing.rows.slice(0, 5).map(row => "." + row), "knvnnnkknmnv", ".kkkvnnnvnvn", "....kknvkknv"]),
      walk1: withHem(nearWing, [".knvnkknmnv", "..kkvnnvnvn", ".....kvkknv"]),
    },
    { rest: part(6, 1, [
      ".kmmkk.kkkkkk..kmk.", "..kmmmmkmmmmmmkmmk.", "..klmmmeeeemmmmmlk.", "..kmmmeeekeemnnnmk", ".knmmmeekkeemnvvvk", ".knmmmeekkeemvvvvvk", "knnmmmmeeeemmmvvvvk", "knnmmmmmmmmmmmmvvvk",
      "knnmmmmmaAAAAAAAvkk", "knnmmmmaAafaaffaafk", "knnmmmmaAakkffffkkk", ".knmmmmaAfkwffffkwk", ".knmmmmAatkwffffkwk", "..knmmmAaatfffffftk", "...knnkAaAatffttfak", "....kkkaAaEeEEeeAak", "......kkaAkEeEEeekk",
    ]) },
  ],
};

const sideCape = part(7, 17, [
  "....kmmmmmk", "...klmmmmmmk", "..kmmmmmmmmmk", ".klmmmmmmmmnk", ".kmmnmmmmmmnk", "knmnvnmmnmmnk", "kmmmnmmnvnmvk", "knvnmnmmnmnvk", ".kknvnvnvnvk", "...kkvkkvkk",
]);
const side = {
  grip: { rest: fist(20, 22), attack0: fistUp(26, 14) },
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 20, y: 22, pose: "down" }, attack0: { x: 26, y: 14, pose: "raise" } },
  layers: [
    { ...strideLegs(11), grounded: true },
    { rest: part(13, 26, ["kaaakaak"]), grounded: true },
    { rest: part(13, 16, ["eEeEeeEeEk", "EeeEeEeEek", "mmmnccccCk", "mmmncccccCk", "mmmncccccCk", "mmmnqqqqqqk", "mmmmqwqqwqk", "mmmvcccccCk", "mmmncccccCk", "vnvncccccCk"]) },
    {
      rest: sideCape,
      walk0: part(5, 17, [...sideCape.rows.slice(0, 6).map(row => ".." + row), ".kmmmnnmmnvnmvk", "knvnmmnmnmmnmvk", ".kkvnnvnvnnvnk", "...kkkvkknvkk"]),
      walk1: withHem(sideCape, [".knvnmnmmnmvk", "..kknvnvnvnvk", "....kkvkkvkk"]),
    },
    {
      rest: part(18, 20, [".kk", "kffk", "kftk", ".kk"]),
      attack0: part(14, 13, [
        "..........kkk", "..........kffk", "........kkkftk", "......klmmmkkk", "..kklmmmmmmnk", ".klmmmmmmnmvk", ".kmmmmnmmnvnk", ".knmmnvnmvnk", "..knvnnvnvk", "...kkvkvkk", ".....k.k",
      ]),
    },
    { rest: part(6, 1, [
      "..kmmkk", "...kmmmmkkkkkk", "...klmmmmmmmmmkk", "..klmmmmmeeeemmk", ".knmmmmmeeekeenkk", ".knmmmmmeekkeevvvk", "knnmmmmmeekkeevvvvk", "knnmmmmmmeeeemmvvvk",
      "knnmmmmmmaAAAAAkvvk", "knnmmmmmaAaafaafkk", "knnmmmmmaAaaffkkfk", ".knmmmmmaAafffkwfk", ".knmmmmmAaatffkwfk", "..knmmmmAaatffffk", "...knnmkAaAatfftk", "....kkkkaAakkkkk", "........kaAk", ".........kk",
    ]) },
  ],
};

/** 外套の背中。羽を 1 段ごとに半分ずらして重ねる */
const cloak = part(3, 16, both([
  "....kmmmmmmmm", "...knmmmmnnmm", "...kvnmmnvvnm", "..klmmnnmmmmn", ".klmmkknnmmnv", "knmmkffkmnnmm", "kmmnktfknvvnm", "knvnnkkmmmmmn", ".kkkvnnnnmmnv", "....knvmmnnmm", ".....kkvnvvnk",
]));
/** 裾の 3 行を横へずらした外套 @param {number} by 右へのドット数 */
const cloakSwung = (by) => part(cloak.x - 1, cloak.y, cloak.rows.map((row, i) => ".".repeat(i > 7 ? 1 + by : 1) + row));
/** 右の翼を上げたときに残る外套 */
const cloakOpen = part(3, 16, cloak.rows.map(row => row.slice(0, 19)));
const wingUpBack = part(wingUp.x, wingUp.y, wingUp.rows.map(row => row.replaceAll("w", "m")));
/** 斜め後ろは、奥の側を 2 列せまくする @param {Part} from */
const narrow = ({ x, y, rows }) => part(x + 2, y, rows.map(row => row.slice(0, 8) + row.slice(10)));

const upSide = {
  grip,
  sink: { idle1: 1, walk0: 1, attack0: 1 }, lean: 1,
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "raise" } },
  layers: [
    { ...strideLegs(10), grounded: true },
    { rest: narrow(cloak), walk0: narrow(cloakSwung(-1)), walk1: narrow(cloakSwung(1)), attack0: narrow(cloakOpen) },
    { rest: NONE, attack0: wingUpBack },
    { rest: part(5, 1, [
      "kmmkk..........kmk", "kmmmkk.kkkkkkk.kmmk", ".kmmmmkmmmmmmmkmmk", ".klmmmmmmmmmmmmmmk", "..klmmmmmmmmmnmmmmk", "..kmlmmmmmmmmnmmmmkk", "..kmmmmmmmmmmnmmmmkvk", ".knmmmmmmmmmmnmmmmkvvk", ".knmmmmmmmmmmnmmmmkvvk",
      ".knmmmmmmmmmmnmmmmnkvk", ".knmmmmmmmmmmnmmmmnkk", ".knnmmmmmmmmmnmmmmnk", "..knmmmmmmmmmnmmmmnk", "..knnmmmmmmmmnmmmnnk", "...knnmmmmmmmnmmnnk", "...kvnnnnnnnnnnnnvk", "....kkvvvvvvvvvvkk",
    ]) },
  ],
};

const up = {
  grip,
  sink: { idle1: 1, walk0: 1, walk1: 1, attack0: 1 },
  hands: { rest: { x: 23, y: 22, pose: "down" }, attack0: { x: 26, y: 13, pose: "overhead" } },
  layers: [
    { ...legs, grounded: true },
    { rest: cloak, walk0: cloakSwung(-1), walk1: cloakSwung(1), attack0: cloakOpen },
    { rest: NONE, attack0: wingUpBack },
    { rest: part(5, 1, both([
      "kmmkkk.kkkk", ".kmmmmkmmmm", ".klmmmmmmmm", "..klmmmmmmm", "..kmlmmmmmm", "..kmmmmmmmn", ".knmmmmmmmn", ".knmmmmmmmn", ".knmmmmmmmn", ".knmmmmmmmn", ".knnmmmmmmn", "..knmmmmmmn", "..knnmmmmmn", "..kvnnmmmmn", "...kvnnnnnn", "....kkvvvvv", "......kkkkk",
    ])) },
  ],
};

/** 1 コマの絵と手の位置 */
export const tamerFrame = heroFrames(TAMER.palette, { down, downSide, side, upSide, up });
