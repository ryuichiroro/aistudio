// 32×32 の主人公が手に持つ武器の絵。アイテムの絵を同じ細かさのまま使い、縁のない絵には暗い縁を足す。
// 待機・歩きは右上へ斜めに構え（default）、攻撃は柄を立てて振り上げる（raise / overhead）。
import { ITEM_SPRITES } from "./index.js";

/** @typedef {{ rows: readonly string[], palette: Readonly<Record<string, string | null>> }} Art */
/** @typedef {{ x: number, y: number }} Point */

const EDGE = "~";
const EDGE_COLOR = "#14121c";

/** 斜めの絵の刃を n ドットぶん短くする（途中の行と列を抜いて詰める）
 * @param {readonly string[]} rows @param {number} n */
const shorten = (rows, n) => rows.filter((_, y) => y < 5 || y >= 5 + n).map(row => row.slice(0, 11 - n) + row.slice(11));

/** 四方に 1 ドット広げ、絵の外側に縁を付ける @param {readonly string[]} rows */
const edged = (rows) => {
  const width = rows[0].length;
  /** @param {number} x @param {number} y */
  const at = (x, y) => rows[y]?.[x] ?? ".";
  return Array.from({ length: rows.length + 2 }, (_, y) => Array.from({ length: width + 2 }, (_, x) => {
    const own = at(x - 1, y - 1);
    if (own !== ".") return own;
    return [[0, -1], [-2, -1], [-1, 0], [-1, -2]].some(([dx, dy]) => at(x + dx, y + dy) !== ".") ? EDGE : ".";
  }).join(""));
};

/** 右上へ向いた絵を 45 度起こして真上に向ける。ドットは 1 つも失わない。
 * @param {readonly string[]} rows @param {Point} grip @returns {{ rows: string[], pivot: Point }} */
const upright = (rows, grip) => {
  /** @type {{ x: number, y: number, c: string }[]} */
  const dots = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === ".") return;
    const across = x - grip.x + y - grip.y;
    dots.push({ x: across, y: y - grip.y - Math.floor(across / 2), c });
  }));
  const left = Math.min(...dots.map(d => d.x)), top = Math.min(...dots.map(d => d.y));
  const grid = Array.from({ length: Math.max(...dots.map(d => d.y)) - top + 1 }, () => Array(Math.max(...dots.map(d => d.x)) - left + 1).fill("."));
  for (const d of dots) grid[d.y - top][d.x - left] = d.c;
  return { rows: grid.map(row => row.join("")), pivot: { x: -left, y: -top } };
};

/** @param {readonly string[]} rows @param {Point} pivot */
const pose = (rows, pivot) => Object.freeze({ rows: Object.freeze([...rows]), pivot: Object.freeze(pivot) });

/** 斜めに描いた武器。grip は手で握る点。shape は形だけ替えるとき、raised は振り上げを専用に描いたとき。
 * @param {Art} art @param {Point} grip
 * @param {{ shape?: readonly string[], raised?: { rows: readonly string[], pivot: Point } }} [options] */
const slanted = ({ rows, palette }, grip, { shape = rows, raised } = {}) => {
  const outlined = "k" in palette;
  const up = raised ?? upright(shape, grip);
  /** @param {readonly string[]} r @param {Point} p */
  const finish = (r, p) => outlined ? pose(r, p) : pose(edged(r), { x: p.x + 1, y: p.y + 1 });
  const raise = finish(up.rows, up.pivot);
  return Object.freeze({ palette: Object.freeze({ ...palette, [EDGE]: EDGE_COLOR }), poses: Object.freeze({ default: finish(shape, grip), raise, overhead: raise }) });
};

/** 上向きに描いた武器。構えも攻撃も同じ向きで持つ @param {Art} art @param {Point} grip */
const straight = ({ rows, palette }, grip) => {
  const held = pose(rows, grip);
  return Object.freeze({ palette, poses: Object.freeze({ default: held, raise: held, overhead: held }) });
};

const S = ITEM_SPRITES;
const SWORD = { x: 3, y: 11 };
const POLE = { x: 5, y: 10 };
const HAMMER = { x: 4, y: 10 };
/** @param {Art} art */
const short = (art) => slanted(art, { x: 3, y: 8 }, { shape: shorten(art.rows, 3) });
/** 幅広の剣の形に、その武器の色を塗る @param {Art} art */
const broad = ({ palette: p }) => slanted({ rows: S.rustsword.rows, palette: { ".": null, k: p.b, O: p.B, o: p.b, r: "#8a90a6", g: p.g, w: p.h, W: p.h } }, { x: 3, y: 12 });
const TWIN = [
  "................", "..........kk....", ".........kGk....", "........kGk.kk..", ".......kGk.kGk..", "......kGk.kGk...",
  ".....kGk.kGk....", "..y.kGk.kGk.....", "..yyGk.kGk......", "...yy.kGk.......", "..wWyykGk.......", ".wWw.yyk........",
  ".ww.wWyy........", "...wWw..........", "...ww...........", "................",
];

// 丸い頭や曲がった刃は、起こすと形が崩れるので振り上げを専用に描く
const HAMMER_UP = { pivot: { x: 4, y: 11 }, rows: [
  ".kkkkkkk.", "kPPPPPPPk", "kPhPYYPPk", "kPPYPPPPk", "kPPYPPPPk", "kPPPYYPPk", "kPPPPPPpk", ".kkkkkkk.",
  "...kWk...", "...kwk...", "...kWk...", "...kwk...", "...kkk...",
] };
const SCYTHE_UP = { pivot: { x: 0, y: 8 }, rows: [
  "bbbb...", "qBBBb..", "q.bBBb.", "q...bBb", "q....bb", "q.....b", "q......", "q......", "Q......", "Q......",
] };
const HALBERD_UP = { pivot: { x: 3, y: 11 }, rows: [
  "...k...", "..kSk..", "..kSk..", ".kRSRk.", "kRRYRRk", "kRRYRRk", ".kkWkk.", "..kwk..", "..kWk..", "..kwk..", "..kWk..", "..kwk..", "..kkk..",
] };
const WHIP_UP = { pivot: { x: 3, y: 9 }, rows: [
  ".kkkk...", "kCcCck..", "kckkcCk.", ".k..kck.", "....kCk.", "...kck..", "..kCk...", "..kck...", "..wWw...", "..wWw...", "...w....",
] };
const CLAW = [
  ".k..k..k.", "kWkkWkkWk", "kWkkWkkWk", "kRkkRkkRk", "kgggggggk", "kGGGGGGGk", ".kfFfFfk.", "..kkkkk..",
];
/** @param {Art} art */
const scythe = (art) => slanted(art, { x: 6, y: 10 }, { raised: SCYTHE_UP });
/** @param {Art} art */
const hammer = (art) => slanted(art, HAMMER, { raised: HAMMER_UP });
const STONE = Object.freeze({ ...S.stonemaul.palette, P: "#8e8a92", p: "#625e68", Y: "#8e8a92" });

/** 武器 id → 手に持つ絵 @type {Readonly<Record<string, import("@kit/pixel").Attachment>>} */
export const HELD_GEAR = Object.freeze({
  club: slanted(S.club, { x: 4, y: 9 }),
  dagger: short(S.dagger),
  greatsword: broad(S.greatsword),
  fangknife: short(S.fangknife),
  venomsickle: scythe(S.venomsickle),
  thunderspear: slanted(S.thunderspear, POLE),
  starsplitter: slanted(S.starsplitter, POLE),
  hatchet: slanted(S.hatchet, { x: 3, y: 11 }),
  kingblade: slanted(S.kingblade, SWORD),
  stonemaul: slanted({ rows: S.dreammallet.rows, palette: STONE }, HAMMER, { raised: { rows: S.stonemaul.rows, pivot: { x: 7, y: 13 } } }),
  rustsword: slanted(S.rustsword, { x: 3, y: 12 }),
  dreammallet: hammer(S.dreammallet),
  frostwhip: slanted(S.frostwhip, { x: 3, y: 12 }, { shape: S.frostwhip.rows.map(row => row.replace(/[hH]/g, ".")), raised: WHIP_UP }),
  twinblades: slanted(S.twinblades, { x: 3, y: 11 }, { shape: TWIN }),
  lastblade: slanted(S.lastblade, { x: 3, y: 13 }),
  galehalberd: slanted(S.galehalberd, { x: 5, y: 11 }, { shape: S.galehalberd.rows.map(row => row.replace(/a/g, ".")), raised: HALBERD_UP }),
  luckmallet: hammer(S.luckmallet),
  dicedagger: short(S.dicedagger),
  nushiclaw: straight({ rows: CLAW, palette: S.nushiclaw.palette }, { x: 4, y: 6 }),
  nushisting: slanted(S.nushisting, POLE),
  nushiscythe: scythe(S.nushiscythe),
  lordblade: slanted(S.lordblade, { x: 3, y: 12 }),
  lordscythe: scythe(S.lordscythe),
});
