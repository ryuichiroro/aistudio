// 一時的な効果の札のアイコン（GD 62 章）。高さ 9 ドット。攻撃・防御は絵の右に上向き / 下向きの矢印を付ける。
import { EFFECTS } from "../effects.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */

const SWORD = [
  "......ww",
  ".....wws",
  "....wws.",
  "...wws..",
  "b.wws...",
  "bbws....",
  ".bb.....",
  "hbbb....",
  "h.......",
];
const SHIELD = [
  "ssswwss",
  "swwwwws",
  "swwswws",
  "swssswb",
  "swwswwb",
  "swwswwb",
  ".swwwb.",
  "..swb..",
  "...b...",
];
const UP = [
  ".....",
  "..c..",
  ".ccc.",
  "ccccc",
  "..c..",
  "..c..",
  "..c..",
  "..c..",
  ".....",
];
const DOWN = UP.toReversed();
const FLAME = [
  "....c....",
  "...cc....",
  "...ccc.c.",
  ".c.ccccc.",
  ".cccycccc",
  "cccyyyccc",
  "ccyywyycc",
  ".cyywyyc.",
  "..cywyc..",
];
const SLEEP = [
  "....ccccc",
  "........c",
  "......cc.",
  ".....c...",
  "....ccccc",
  "ccc......",
  "..c......",
  ".c.......",
  "ccc......",
];
const POISON = [
  "....c....",
  "....c....",
  "...ccc...",
  "..ccccc..",
  ".cwccccc.",
  ".cwccccc.",
  ".cccccoc.",
  "..cccoc..",
  "...ccc...",
];
const BIND = [
  ".ccc.ccc.",
  "c...c...c",
  "c..c.c..c",
  "c...c...c",
  ".ccc.ccc.",
  "....c....",
  "...ccc...",
  "..ccccc..",
  ".ccccccc.",
];
const ENCHANT = [
  "..ccccc..",
  ".c.....c.",
  "c..ccc..c",
  "c.c...c.c",
  "c.c.w.c.c",
  "c.c..cc.c",
  "c..c....c",
  ".c..cccc.",
  "..c......",
];
const HAZE = [
  ".........",
  "..ccc....",
  ".ccwcccc.",
  "ccwwccccc",
  "ccccccccc",
  ".........",
  ".ccccccc.",
  ".........",
  "...ccccc.",
];
const CHARM = [
  ".cc...cc.",
  "cwcc.cccc",
  "cwccccccc",
  "ccccccccc",
  ".ccccccc.",
  "..ccccc..",
  "...ccc...",
  "....c....",
  ".........",
];
const WHISTLE = [
  "......c.c",
  ".....c.c.",
  ".........",
  "ccccccccc",
  "cwwwwwccc",
  "ccccccc..",
  "ccooccc..",
  "ccooccc..",
  ".ccccc...",
];
const LURE = [
  "c..c..c..",
  "cc.c.cc..",
  "ccccccc..",
  "cwcwcwc..",
  "ccccccc..",
  ".........",
  "..s...s..",
  ".s...s...",
  "..s...s..",
];
const GALE = [
  "....ccc..",
  "...c...c.",
  ".......c.",
  "wwwwwwc..",
  ".........",
  "cccccccc.",
  "........c",
  ".www....c",
  "....wccc.",
];
const QUARRY = [
  "ccc...ccc",
  "c.......c",
  "c...w...c",
  "....w....",
  "..wwwww..",
  "....w....",
  "c...w...c",
  "c.......c",
  "ccc...ccc",
];
const BEAT = [
  ".cc...cc.",
  "cwwc.cccc",
  "cwcccwccc",
  "cccccwccc",
  "wwccwcwww",
  ".cwwccwc.",
  "..cwccc..",
  "...ccc...",
  "....c....",
];
const BREATH = [
  "......ccc",
  "....ccccc",
  "..ccccwcc",
  ".ccccwcc.",
  ".cccwccc.",
  ".ccwccc..",
  ".cwccc...",
  ".wcc.....",
  "w........",
];
const BURN = [
  "..c......",
  "..cc...c.",
  "c.ccc.cc.",
  "cccrcccc.",
  "ccrrrccrc",
  "crryrrrrc",
  "crryyrrc.",
  ".cryyrc..",
  "..cccc...",
];
const WARD = [
  "..ccccc..",
  ".cccwccc.",
  ".cccwccc.",
  ".cwwwwwc.",
  ".cccwccc.",
  ".cccwccc.",
  "..ccccc..",
  "...ccc...",
  "....c....",
];
const HEART = [
  ".......",
  ".cc.cc.",
  "cwwcccc",
  "cwccccc",
  "ccccccc",
  ".ccccc.",
  "..ccc..",
  "...c...",
  ".......",
];
const LINK = [
  ".cccc....",
  "cw...c...",
  "c....c...",
  "c..cccc..",
  ".cccc..c.",
  "...c....c",
  "...c...wc",
  "....cccc.",
  ".........",
];
/** 絵の横に矢印を並べる @param {readonly string[]} art @param {readonly string[]} arrow @returns {Pixmap} */
const beside = (art, arrow) => art.map((row, i) => `${row}.${arrow[i]}`);

/** @type {Readonly<Record<keyof typeof EFFECTS, Pixmap>>} */
const ROWS = Object.freeze({
  boost: FLAME, atkUp: beside(SWORD, UP), atkDown: beside(SWORD, DOWN), defUp: beside(SHIELD, UP), defDown: beside(SHIELD, DOWN),
  sleep: SLEEP, poison: POISON, bind: BIND, enchant: ENCHANT, haze: HAZE, burn: BURN, charm: CHARM, recruit: WHISTLE, lure: LURE, gale: GALE, quarry: QUARRY, beat: BEAT, breath: BREATH, ward: WARD, fervor: beside(HEART, UP), spur: HEART, chain: LINK,
});

/** 効果 → 絵とパレット（c は効果の色） @type {Readonly<Record<keyof typeof EFFECTS, { rows: Pixmap, palette: import("@kit/pixel").Palette }>>} */
export const EFFECT_ICONS = Object.freeze(/** @type {any} */ (Object.fromEntries(Object.entries(ROWS).map(([id, rows]) => [id, {
  rows,
  palette: { ".": null, c: EFFECTS[/** @type {keyof typeof EFFECTS} */ (id)].color, w: "#f4f6ff", s: "#9aa4bd", b: "#5b6480", h: "#8a5a34", y: "#ffd36b", r: "#e0452f", o: "#2a1f38" },
}]))));
