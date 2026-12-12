// ぬしの装備の絵（GD 53 章。16×16、1 コマ）。大爪・羽衣・花冠・宝珠・炉心は描き下ろし、ほかは形を借りたパレット違い。重ね絵は近い形のものを使う。
import { ARMOR } from "./gear.js";
import { VENOMSICKLE_SPRITE, THUNDERSPEAR_SPRITE } from "./gear2.js";
import { WORN_GEAR } from "./gear-worn.js";

/** @param {readonly string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze([...rows]) });

/** 装備 id → 絵 */
export const NUSHI_GEAR_SPRITES = Object.freeze({
  nushiclaw: sprite([
    "................",
    "..k...k...k.....",
    ".kWk.kWk.kWk....",
    ".kWk.kWk.kWk....",
    ".kWWkkWWkkWWk...",
    "..kWWkkWWkkWWk..",
    "..kRWWkRWWkRWk..",
    "...kRWkkRWkRWk..",
    "...kRRkRRkRRk...",
    "...kggggggggk...",
    "...kGGGGGGGGk...",
    "....kffffffk....",
    "....kfFfFfFk....",
    "....kffffffk....",
    ".....kkkkkk.....",
    "................",
  ], { k: "#2a1418", W: "#fff0e0", R: "#d1462f", g: "#8a5a20", G: "#ffd75e", f: "#7a3a24", F: "#b0603a" }),
  nushisting: sprite(THUNDERSPEAR_SPRITE.rows, { y: "#7a2a9a", Y: "#d08aff", g: "#8fe07a", q: "#2f5a2a" }),
  nushiscythe: sprite(VENOMSICKLE_SPRITE.rows, { b: "#4a2a8a", B: "#c0a0ff", q: "#e0b04a", Q: "#2a1e3a" }),
  nushiplume: sprite([
    "................",
    "....kk....kk....",
    "...kWWkkkkWWk...",
    "..kWWWggggWWWk..",
    ".kWWWWWRRWWWWWk.",
    ".kWbWWWggWWWbWk.",
    "kWWbWWWWWWWWbWWk",
    "kWbbWbWWWWbWbbWk",
    "kWbkWbWWWWbWkbWk",
    "kbk.kWWbbWWk.kbk",
    ".k..kWbWWbWk..k.",
    "....kWbWWbWk....",
    "...kWbWbbWbWk...",
    "...kbWkbbkWbk...",
    "....kk.kk.kk....",
    "................",
  ], { k: "#1e3a5a", W: "#e8f6ff", b: "#7ac0f0", g: "#e0b04a", R: "#d6334a" }),
  nushirock: sprite(ARMOR, { a: "#4a2f18", A: "#c08a4a", h: "#ffd75e" }),
  nushicrown: sprite([
    "................",
    "................",
    ".......PP.......",
    "......PyyP......",
    "..pp..PyyP..pp..",
    ".pYYp..PP..pYYp.",
    ".pYYp.gGGg.pYYp.",
    "..ppgGGggGGgpp..",
    "..gGGgg..ggGGg..",
    ".gGg........gGg.",
    ".gGg........gGg.",
    "..gGGgg..ggGGg..",
    "...ggGGGGGGgg...",
    ".....gggggg.....",
    "................",
    "................",
  ], { P: "#ff8fb0", y: "#fff0a0", p: "#c79bff", Y: "#ffe070", g: "#2f6a2a", G: "#7fd27f" }),
  nushipearl: sprite([
    "................",
    "......kkkk......",
    "....kkBBBBkk....",
    "...kBBhhBBBBk...",
    "..kBBhhBBBBBBk..",
    "..kBhhBBBBBCBk..",
    ".kBBhBBBBBBCBBk.",
    ".kBBBBBBBBCCBBk.",
    ".kBBBBBBBCCBBBk.",
    ".kbBBBBCCCBBBbk.",
    "..kbBBBBBBBBbk..",
    "..kgbbBBBBbbgk..",
    "...kgggggggGk...",
    "..kGGGGGGGGGGk..",
    "..kkkkkkkkkkkk..",
    "................",
  ], { k: "#1a2a4a", B: "#4f9aff", b: "#2a5ab0", C: "#8fe0f0", h: "#ffffff", g: "#8a5a20", G: "#ffd75e" }),
  nushicore: sprite([
    "................",
    "......kkkk......",
    "..kk..kMMk..kk..",
    ".kMMkkMMMMkkMMk.",
    ".kMMMMmmmmMMMMk.",
    "..kMmmrrrrmmMk..",
    "..kMmrRRRRrmMk..",
    "kkMmrRYYYYRrmMkk",
    "kMMmrRYhhYRrmMMk",
    "kkMmrRYYYYRrmMkk",
    "..kMmrRRRRrmMk..",
    "..kMmmrrrrmmMk..",
    ".kMMMMmmmmMMMMk.",
    ".kMMkkMMMMkkMMk.",
    "..kk..kkkk..kk..",
    "................",
  ], { k: "#1a1c24", M: "#9aa0b4", m: "#5b6075", r: "#8a1e1a", R: "#ff6a2a", Y: "#ffd75e", h: "#ffffff" }),
});

/**
 * ある装備の重ね絵の記号を置き換えたもの（パレットは共通なので、記号を変えると色が変わる）。
 * @param {import("./index.js").WornArt} base
 * @param {Readonly<Record<string, string>>} swap
 * @returns {import("./index.js").WornArt}
 */
function recolor(base, swap) {
  const poses = Object.entries(base.art.poses).map(([name, p]) => [name, Object.freeze({ ...p, rows: Object.freeze(p.rows.map((r) => [...r].map((c) => swap[c] ?? c).join(""))) })]);
  return Object.freeze({ ...base, art: Object.freeze({ ...base.art, poses: Object.freeze(Object.fromEntries(poses)) }) });
}

/** 装備 id → 主人公に重ねる絵 @type {Readonly<Record<string, import("./index.js").WornArt>>} */
export const NUSHI_GEAR_WORN = Object.freeze({
  nushiclaw: recolor(WORN_GEAR.fangknife, { v: "J", V: "K" }),
  nushisting: recolor(WORN_GEAR.thunderspear, { y: "P", Y: "u", Q: "U" }),
  nushiscythe: recolor(WORN_GEAR.venomsickle, { u: "a", Q: "g" }),
  nushiplume: recolor(WORN_GEAR.mistrobe, { f: "J", F: "E" }),
  nushirock: recolor(WORN_GEAR.ironmail, { I: "g", i: "z" }),
  nushicrown: recolor(WORN_GEAR.pendant, { j: "u", P: "P" }),
  nushipearl: recolor(WORN_GEAR.talisman, { J: "E", K: "E" }),
  nushicore: recolor(WORN_GEAR.talisman, { J: "B", K: "K" }),
});
