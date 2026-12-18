// 運の武器・防具 3 個の絵（GD 170 章）: 形を借りたパレット違いと、主人公に重ねる絵。
import { DAGGER_SPRITE, VEST_SPRITE } from "./gear.js";
import { MORE_GEAR_SPRITES } from "./gear4.js";
import { WORN_GEAR, recolor } from "./gear-worn.js";

/** @param {readonly string[]} rows @param {Record<string, string | null>} palette */
const sprite = (rows, palette) => Object.freeze({ palette: Object.freeze({ ".": null, ...palette }), rows: Object.freeze([...rows]) });

/** 装備 id → 絵 */
export const LUCK_GEAR_SPRITES = Object.freeze({
  /** 福招きの小槌: 赤い槌に金の紋 */
  luckmallet: sprite(MORE_GEAR_SPRITES.dreammallet.rows, { k: "#4a1218", P: "#d8404a", p: "#a02834", h: "#ffc0b8", Y: "#ffd86a", w: "#8a6a1a", W: "#ffe89a" }),
  /** 賽の目の短剣: 白い刃に若葉色の鍔 */
  dicedagger: sprite(DAGGER_SPRITE.rows, { b: "#2f7a4a", B: "#f4fff0", g: "#ffd86a", h: "#1e5a3a" }),
  /** 福招きの半纏 */
  luckcoat: sprite(VEST_SPRITE.rows, { a: "#4a1218", A: "#d8404a", h: "#ffd86a" }),
});

/** 装備 id → 主人公に重ねる絵 @type {Readonly<Record<string, import("./index.js").WornArt>>} */
export const LUCK_GEAR_WORN = Object.freeze({
  luckmallet: recolor(WORN_GEAR.club, { q: "B", Q: "K" }),
  dicedagger: recolor(WORN_GEAR.dagger, { W: "G" }),
  luckcoat: recolor(WORN_GEAR.vest, { L: "K", l: "B" }),
});
