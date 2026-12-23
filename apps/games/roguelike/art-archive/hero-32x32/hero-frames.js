// HERO3A の前に使っていた主人公 2 人の 32×32 の組み立て（旅人の正面絵は、描き直すまで src のものを使う）。
import { AMBER } from "../../src/data/sprites/hero-traveler.js";
import { SILVER } from "./swordsman.js";

/** 旧い正面絵 */
export const OLD_SPRITES = Object.freeze({ A: SILVER, B: AMBER });

/** @typedef {import("../../src/data/sprites/index.js").HeroView} View */
/** @typedef {import("../../src/data/sprites/index.js").HeroPose} Pose */
/** @typedef {import("../../src/data/hero-look.js").HeroLook} HeroLook */

/** 元絵を 32×32 の枠の中央へ寄せる量（右へのドット数）。全コマで揃える @type {Readonly<Record<HeroLook, number>>} */
export const HERO_SHIFT = Object.freeze({ A: 1, B: 3 });

const faces = {
  downSide: [
    "kshddhdhhdhddsdsk", "ksddsdhdsdhdtddsk", "kbsddsdstsdstffsk",
    "kkbsdtkkkffftkkk", "kkbstfkwhfffthwk", "kkbtftkwkfffkwk",
    ".kbsttfffffftfk", "..kkbkkttffftk",
  ],
  side: [
    "kshddhdhhdhddsdsk", "kdddsddhssdhddssk", "kbsddsdsttssdtfsk",
    "kbsbdsstfftstkkk", "kbsbbssktftfkhwk", ".kbbssbktfffkwkfk",
    "..kbbbsktfffftk", "...kkbbkttftk",
  ],
  upSide: [
    "kshddhdhhdddsdsk", "kddhddshdddsddsdk", "ksdhddsdhddssddsk",
    "kbssddssddsbsddsk", "kbsbsdsbssbsbssktk", ".kbbbssdbbbsbskftk",
    "..kbbbsbbbsbbkttk", "...kkkkbbbbbkkk",
  ],
  up: [
    "ksdhdddshhdddhssk", "kddhsddhhddshddsk", "ksddssddhddssddsk",
    "kbssdsdsbdsdsdssk", "kbsbsdsbsbsbsssbk", ".kbbssdbsbdsbbbk",
    "..kbbbsbbbsbbbk", "...kkbbbbbbbkk",
  ],
};
const cape = [
  "kkgrrrrRrgkk", "kcggRRRggcck", "kCchccgcchCk", "kCccCgcCcccCk",
  "kcCcCccCccCck", "kcCcCccCcccCk", "kCcCcccCcccCck", "kcCccCcccCccCk",
  "kccCccCccCcCck", "kCgggCgggCgggk", ".kkkCkkkCkkkk",
];
const profile = [
  "...kgrrrrgkk", "..kcggRRRggk", ".kCcchcccsck", ".kcCccCckpsk",
  "kccCcgCckpsk", "kCcCccCckffk", "kCccCcCckttk", "kcCcCckppkk",
  "kCcCckpppk", "kcCckpppk", "kkk.kppk",
];

/** 32×32 の基礎絵と取り付け位置を作る。右向きの反転は全レイヤー合成後。
 * @param {HeroLook} look @param {View} view @param {Pose} pose @param {number} index
 * @param {boolean} armed */
export function heroFrameArt(look, view, pose, index, armed) {
  const silver = look === "A";
  const sprite = OLD_SPRITES[look];
  const back = view === "up" || view === "upSide";
  const side = view === "side";
  const straight = view === "up" || view === "down";
  // 横・斜めは頭を胴の中心に寄せ、足を肩の下に置く。
  const headOffset = side ? -2 : straight ? 0 : -1;
  const bodyOffset = side ? 1 : 0;
  const feetOffset = straight ? 0 : 1;
  const attack = pose === "attack";
  const walk = pose === "walk";
  const bob = attack ? 1 : index;
  const lean = attack && !straight ? 2 : 0;
  const grid = Array.from({ length: 32 }, () => Array(32).fill("."));
  /** @param {number} x @param {number} y @param {string} row */
  const put = (x, y, row) => {
    if (y < 0 || y >= grid.length) return;
    for (const [i,c] of [...row].entries()) if (c !== "." && x+i >= 0 && x+i < 32) grid[y][x+i] = c;
  };
  const shift = HERO_SHIFT[look];
  // 靴は歩くと交互に上げ、攻撃時には足を開く。
  for (const foot of [-1,1]) {
    const stride = walk ? (index ? 1 : -1) : 0;
    const dx = attack ? foot : walk ? foot * (side ? stride : -1) : 0;
    const dy = stride === foot ? -2 : 0;
    const x = silver ? 14 : 13;
    for (let y = 25; y < 31; y++) {
      const start = foot < 0 ? x - 7 : x;
      put(start + shift + feetOffset + dx, y + dy, sprite.rows[y].slice(start,start + 7));
    }
  }
  const flutter = walk || attack ? -2 : -index;
  for (let y = 16; y < 26; y++) {
    const row = sprite.rows[y];
    const end = armed || attack || !straight ? (silver ? 22 : 20) : 32;
    put(shift + (y < 20 ? lean : 0), y + (y < 24 ? bob : 0), row.slice(0,end));
    if (flutter && y < 24) put(shift + flutter, y + bob, row.slice(0,8));
  }
  if (back || side) {
    const art = back ? cape : profile;
    for (const [i,row] of art.entries()) put((side ? 7 : 9) + bodyOffset + lean + (i > 5 ? flutter : 0),16+i+bob,row);
  }
  if (!straight && !back) put(13 + lean, 16 + bob, "krrttRk");
  // 顔の輪郭と後ろ髪。上半分には選択した髪型をそのまま使う。
  for (let y = 0; y < 16; y++) {
    const row = sprite.rows[y];
    const cut = view === "down" || y < 8 ? 32 : silver ? 8 : 6;
    put(shift + lean + (side ? 1 : 0) + headOffset, y+bob, row.slice(0,cut));
  }
  if (view !== "down") {
    for (const [i,row] of faces[view].entries()) put((side ? 10 : 8) + lean + headOffset,8+i+bob,row);
  }
  if (back && silver) {
    for (const [i,row] of ["kgggk","ksssdk","kdhhdk","ksdhhsk","kbsdhdk",".ksdhk","..ksk"].entries()) {
      put((straight ? 12 : 9) + headOffset + (i > 3 ? flutter : 0),13+i+bob,row);
    }
  }
  const handX = attack ? 25 : side ? 20 : back ? 22 : silver ? 21 : straight ? 22 : 19;
  const handY = attack ? 14 : 21 + bob;
  if (attack) {
    for (const [i,row] of ["...kffk","..kfttk",".ksskk","kccsk","kCck","kkk"].entries()) put(21,13+i,row);
  } else if (!straight || back) {
    put(handX-1,handY-1,"kskk");
    put(handX-1,handY,"kffk");
    put(handX-1,handY+1,"kttk");
    put(handX-1,handY+2,".kk");
  }
  if (!armed && (attack || !straight || back)) {
    const blade = silver ? "h" : "g";
    if (attack) {
      for (let i=0;i<8;i++) put(handX,handY-9+i,i ? "k"+blade+"sk" : ".kk");
      put(handX-1,handY-1,"kggggk");
    } else {
      for (let i=0;i<6;i++) put(handX+i,handY-i,"k"+blade+"k");
      put(handX,handY,"gg");
    }
  }
  return {
    rows: grid.map(row => row.join("")), palette: sprite.palette,
    anchors: {
      hand: { x: handX, y: handY, pose: attack ? straight ? "overhead" : "raise" : straight ? "down" : "default" },
      body: { x: (straight ? 10 : 11) + bodyOffset + lean, y: 18 + bob, pose: back ? "back" : straight ? "front" : "default" },
    },
  };
}
