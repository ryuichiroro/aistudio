// P16 で足したアイテムと装備品の床の絵（16×16、1 コマ）。形は小さく描いて 16×16 の中央に置く（center）。
// gear.js の形（カード・瓶・刃・鎧・輪・首飾り）と癒し草の形はパレット違いで使い回す。
import { BOTTLE, CARD, BLADE, ARMOR, RING, AMULET } from "./gear.js";
import { HERB_SPRITE } from "./items.js";

const SIZE = 16;

/**
 * 小さな絵を 16×16 の中央に置く（行の長さがそろっていなくてよい。右を透明で埋める）。
 * @param {string[]} art
 * @returns {string[]}
 */
function center(art) {
  const w = Math.max(...art.map((r) => r.length));
  const left = Math.floor((SIZE - w) / 2);
  const top = Math.floor((SIZE - art.length) / 2);
  const blank = ".".repeat(SIZE);
  const rows = art.map((r) => (".".repeat(left) + r.padEnd(w, ".")).padEnd(SIZE, "."));
  return [...Array(top).fill(blank), ...rows, ...Array(SIZE - top - rows.length).fill(blank)];
}

/** @param {string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze(rows) });

const SCROLL = center([
  ".oooooooooo.",
  "oPppppppppPo",
  "oPprrrrrppPo",
  "oPpppppppPo.",
  ".oPprrrrppPo",
  ".oPpppppppPo",
  ".oPprrrppPo.",
  ".oPpppppppPo",
  "oPppppppppPo",
  ".oooooooooo.",
]);

const ARROW = center([
  "..........hh",
  ".........hHh",
  "........sHh.",
  ".......s....",
  "......s.....",
  ".....s......",
  "....s.......",
  "...s........",
  "ffs.........",
  "fff.........",
  ".f..........",
]);

const BOMB = center([
  "......yf",
  ".....f..",
  "...kkf..",
  ".kkBBkk.",
  "kBhBBBBk",
  "kBhBBBBk",
  "kBBBBBBk",
  "kbBBBBbk",
  ".kbbbbk.",
  "..kkkk..",
]);

const BELL = center([
  "....rr....",
  "...rRRr...",
  "...kyyk...",
  "..kyYyyk..",
  "..kyYyyk..",
  ".kyYyyyyk.",
  ".kyYyyyyk.",
  "kyyyyyyyyk",
  "kkkkkkkkkk",
  "....kk....",
]);

const JAR = center([
  "..s.s..",
  ".s.s.s.",
  "..cccc.",
  ".cCCCCc",
  "kLLLLLLk",
  "kLhLLLLk",
  "kLhLLLLk",
  "kLLLLLLk",
  ".kLLLLk.",
  "..kkkk..",
]);

const SICKLE = center([
  "...bbbb...",
  ".bbBBBBb..",
  "bBb....Bb.",
  "bb......b.",
  "b.....q...",
  ".....q....",
  "....q.....",
  "...q......",
  "..Q.......",
  ".Q........",
]);

const SPEAR = center([
  "..........yy",
  ".........yYy",
  "........yYy.",
  ".......gyy..",
  "......q.g...",
  ".....q......",
  "....q.......",
  "...q........",
  "..q.........",
  ".q..........",
  "q...........",
]);

const AXE = center([
  "......aaa...",
  ".....aAAAa..",
  "....aAAAAAa.",
  "....aAqAAAa.",
  ".....aqAAa..",
  "......qaa...",
  ".....q......",
  "....q.......",
  "...q........",
  "..q.........",
  ".Q..........",
]);

const CLOAK = center([
  "...kkkk...",
  "..kCggCk..",
  ".kCCCCCCk.",
  ".kCcCCcCk.",
  "kCCCCCCCCk",
  "kCcCCCCcCk",
  "kCCCCCCCCk",
  "kCcCCCCcCk",
  "kCCCCCCCCk",
  ".kkkkkkkk.",
]);

const EARRING = center([
  "..rr..",
  ".r..r.",
  ".r..r.",
  "..rr..",
  "..r...",
  ".eEe..",
  "eEEEe.",
  ".eEe..",
  "..e...",
]);

/** 清めの葉 */
export const CLEARLEAF_SPRITE = sprite(/** @type {string[]} */ ([...HERB_SPRITE.rows]), { g: "#2f6a7a", G: "#8fe0d8", s: "#7a5a32" });
/** 堅めの香 */
export const HARDINCENSE_SPRITE = sprite(JAR, { s: "#c8ccd6", c: "#5a4a2a", C: "#b09050", k: "#1e2a4a", L: "#3f6ad6", h: "#a8c8ff" });
/** 萎えの霧 */
export const WITHERFOG_SPRITE = sprite(JAR, { s: "#9a8ab0", c: "#3a2a3a", C: "#7a6a7a", k: "#2a1e3a", L: "#7a4a9a", h: "#d0b0f0" });
/** 苦よもぎ玉 */
export const BITTERBALL_SPRITE = sprite(BOMB, { y: "#d6e04a", f: "#7a5a32", k: "#1e3a1e", B: "#4f9a3a", b: "#2f6a2a", h: "#b0f0a0" });
/** 貫き矢 */
export const PIERCER_SPRITE = sprite(ARROW, { h: "#5b6070", H: "#d8dde6", s: "#a4703c", f: "#e8eef5" });
/** 澄み鈴 */
export const CLEARBELL_SPRITE = sprite(BELL, { r: "#d1462f", R: "#ff8a6a", k: "#6a5320", y: "#e0c060", Y: "#fff0b0" });
/** はぜ玉 */
export const BURSTBALL_SPRITE = sprite(BOMB, { y: "#ffd75e", f: "#7a5a32", k: "#1a1418", B: "#a02a2a", b: "#5a1a1a", h: "#ff9a8a" });
/** 払い札 */
export const BANISHCARD_SPRITE = sprite(/** @type {string[]} */ (CARD), { p: "#3a2a55", P: "#e8dcff", m: "#8a4ad6" });
/** 古老の手記 */
export const OLDNOTES_SPRITE = sprite(SCROLL, { o: "#4a2f18", p: "#e8d8a8", P: "#b09a68", r: "#5a4a3a" });
/** 育ての雫 */
export const GROWDROP_SPRITE = sprite(/** @type {string[]} */ (BOTTLE), { c: "#6b4a2a", C: "#a8774a", g: "#cfe3ea", L: "#e0b04a", h: "#fff0b0" });
/** 吸い牙の小刀 */
export const FANGKNIFE_SPRITE = sprite(/** @type {string[]} */ (BLADE), { b: "#8a7a58", B: "#f0e6cc", g: "#7a1a28", h: "#3a2418" });
/** 毒草の鎌 */
export const VENOMSICKLE_SPRITE = sprite(SICKLE, { b: "#2f6a2a", B: "#8fe07a", q: "#7a5a32", Q: "#4a2f18" });
/** 雷鳴の槍 */
export const THUNDERSPEAR_SPRITE = sprite(SPEAR, { y: "#c09020", Y: "#fff0a0", g: "#e0b04a", q: "#5a4a8a" });
/** 星砕きの斧 */
export const STARSPLITTER_SPRITE = sprite(AXE, { a: "#2a2e4a", A: "#9aa8e0", q: "#6a4a2a", Q: "#e0c060" });
/** 茨の外套 */
export const THORNCLOAK_SPRITE = sprite(CLOAK, { k: "#1a2a14", C: "#3f6a2a", c: "#a03a5a", g: "#c9a24a" });
/** 霧織りの衣 */
export const MISTROBE_SPRITE = sprite(CLOAK, { k: "#3a4a6a", C: "#c8d8f0", c: "#8090b8", g: "#ffffff" });
/** 竜骨の鎧 */
export const DRAGONMAIL_SPRITE = sprite(/** @type {string[]} */ (ARMOR), { a: "#6a5a3a", A: "#f0ead8", h: "#b0a080" });
/** 健脚の足輪 */
export const ANKLET_SPRITE = sprite(/** @type {string[]} */ (RING), { j: "#8a5a20", J: "#d08a3a" });
/** 学びの耳飾り */
export const EARRING_SPRITE = sprite(EARRING, { r: "#c9a24a", e: "#2f6a9a", E: "#7ad0ff" });
/** 不屈の護符 */
export const TALISMAN_SPRITE = sprite(/** @type {string[]} */ (AMULET), { c: "#c03030", g: "#d8d0b8", J: "#f4f0e0", h: "#c03030" });

/** 主寄せの香炉（P27。GD 32 章） */
export const NUSHILURE_SPRITE = sprite(center([
  "...s..s...",
  "....s..s..",
  "...s..s...",
  "..kkkkkk..",
  ".kgGggGgk.",
  "kggggggggk",
  "kpppppppPk",
  "kpprrppPPk",
  ".kpppppPk.",
  "..kkkkkk..",
  "..kk..kk..",
]), { s: "#c8b8e8", k: "#2a1a30", g: "#e0b04a", G: "#fff0b0", p: "#6a3a8a", P: "#3a1a50", r: "#ff8ad8" });
