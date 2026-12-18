// 鉄壁反撃の防具の絵（GD 171 章）: 形を借りたパレット違いと、主人公に重ねる絵。
import { IRONMAIL_SPRITE } from "./gear.js";
import { WORN_GEAR, recolor } from "./gear-worn.js";

/** 装備 id → 絵 */
export const GUARD_GEAR_SPRITES = Object.freeze({
  /** 報いの鋼鎧: 青鋼に赤い縁 */
  vengemail: Object.freeze({ palette: Object.freeze({ ...IRONMAIL_SPRITE.palette, a: "#4a1218", A: "#4a6a8a", h: "#ffb04a" }), rows: IRONMAIL_SPRITE.rows }),
});

/** 装備 id → 主人公に重ねる絵 @type {Readonly<Record<string, import("./index.js").WornArt>>} */
export const GUARD_GEAR_WORN = Object.freeze({
  vengemail: recolor(WORN_GEAR.ironmail, { I: "r", i: "K" }),
});
