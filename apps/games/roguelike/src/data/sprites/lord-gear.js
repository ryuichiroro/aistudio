// ぬし専用モンスターの装備の絵（GD 91 章）: 竜剣は描き下ろし、ほかは形を借りたパレット違い。重ね絵は近い形のものを使う。
import { IRONMAIL_SPRITE } from "./gear.js";
import { THORNCLOAK_SPRITE, VENOMSICKLE_SPRITE } from "./gear2.js";
import { WORN_GEAR, recolor } from "./gear-worn.js";
import { NUSHI_GEAR_SPRITES } from "./nushi-gear.js";

/** @param {readonly string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze([...rows]) });

/** 装備 id → 絵 */
export const LORD_GEAR_SPRITES = Object.freeze({
  lordblade: sprite([
    "...........kkkkk",
    "..........kRYYhk",
    ".........kRYhYRk",
    "........kRYhYRk.",
    ".......kRYhYRkk.",
    ".....kkRYhYRkRk.",
    "....kRRYhYRkkk..",
    ".kk.kRYhYRRk....",
    "kGGkkYhYRkk.....",
    ".kGGkkYRRk......",
    "..kGggkkk.......",
    "..kggGGkk.......",
    ".kfkkkGGGk......",
    "kfFk..kkGk......",
    "krfk....kk......",
    ".kk.............",
  ], { k: "#1a0608", R: "#b0201c", Y: "#ff8a2a", h: "#fff0a0", g: "#a8782a", G: "#ffd86a", f: "#5a2a3a", F: "#8a4a5a", r: "#ff4a3a" }),
  lordscythe: sprite(VENOMSICKLE_SPRITE.rows, { b: "#1e5a4a", B: "#8affd8", q: "#e0c070", Q: "#241a3a" }),
  lordscale: sprite(IRONMAIL_SPRITE.rows, { a: "#0a1a34", A: "#1c5a8a", h: "#4affea" }),
  lordmantle: sprite(THORNCLOAK_SPRITE.rows, { k: "#12061e", C: "#5a1a6a", c: "#ff4a6a", g: "#ffd86a" }),
  lordheart: sprite(NUSHI_GEAR_SPRITES.nushicore.rows, { k: "#0a0c16", M: "#ffd25a", m: "#a8782a", r: "#1a4a8a", R: "#2a9ae0", Y: "#8af0ff", h: "#ffffff" }),
});

/** 装備 id → 主人公に重ねる絵 @type {Readonly<Record<string, import("./index.js").WornArt>>} */
export const LORD_GEAR_WORN = Object.freeze({
  lordblade: recolor(WORN_GEAR.greatsword, { n: "z", N: "K" }),
  lordscythe: recolor(WORN_GEAR.venomsickle, { u: "G", Q: "A" }),
  lordscale: recolor(WORN_GEAR.ironmail, { I: "R", i: "r" }),
  lordmantle: recolor(WORN_GEAR.thorncloak, { d: "A", D: "K" }),
  lordheart: recolor(WORN_GEAR.talisman, { J: "B", K: "E" }),
});
