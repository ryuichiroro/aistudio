// 状態異常「炎上」で足元につく炎の見た目（GD 262 章）: コマの絵・段階ごとの炎の並び・火の粉・燃え上がり。色は @kit/styles のトークンだけ。
import { flipX } from "@kit/pixel";
import { COLOR } from "@kit/styles";

/** 赤い外側と、橙の内側。SS の炎（金と白）と見分けられるように、黄色は使わない @type {import("@kit/pixel").Palette} */
export const BURN_PALETTE = Object.freeze({ ".": null, r: COLOR.blood, o: COLOR.hot });

/** 2 枚と、その左右反転で 1 周 @param {readonly string[]} a @param {readonly string[]} b @returns {readonly (readonly string[])[]} */
const cycle = (a, b) => Object.freeze([a, b, flipX(a), flipX(b)]);

/** 炎の絵（高さの順）。どれも 4 コマで、下端が足元 */
export const BURN_ART = Object.freeze({
  low: cycle(
    ["..r..", ".rr..", ".ror.", "rroor", ".ooo."],
    ["...r.", ".rrr.", ".ror.", "rroor", ".ooo."]),
  small: cycle(
    ["..r..", "..r..", ".rr..", ".ror.", "rroor", ".ooo."],
    ["...r.", "..rr.", ".rrr.", ".ror.", "rroor", ".ooo."]),
  medium: cycle(
    ["...r...", "..rr...", ".rrrr..", ".rroor.", "rrooorr", ".rooor.", "..ooo.."],
    [".....r.", "...rr..", "..rrrr.", ".roorr.", "rrooorr", "rroooor", "..ooo.."]),
  tall: cycle(
    ["...r...", "..rr...", "..rr.r.", "..rrrr.", ".rrorr.", ".rroor.", "rroorrr", "rrooorr", "rroooor", "..ooo.."],
    ["..r....", "....r..", ".r.rr..", ".rrrr..", ".rrorr.", "rrroor.", "rroorrr", "rrooorr", "rrooorr", "..ooo.."]),
});

/**
 * 段階 1・2・3 の炎。x は中心の位置（体の幅に対する割合）、y は下端の高さ（省くと base。段階 1 は敵の HP バーに隠れないように上げる）、front は体の前に描くか（顔を隠さないように、前は低い low と small だけ）、embers は火の粉の数
 * @type {readonly Readonly<{ embers: number, flames: readonly Readonly<{ x: number, y?: number, art: keyof typeof BURN_ART, front: boolean }>[] }>[]}
 */
export const BURN_STAGES = Object.freeze([
  { embers: 0, flames: [{ x: 0.88, y: 0.84, art: "small", front: true }] },
  { embers: 3, flames: [{ x: 0.06, art: "medium", front: false }, { x: 0.94, art: "medium", front: false }] },
  { embers: 6, flames: [{ x: 0.04, art: "tall", front: false }, { x: 0.96, art: "tall", front: false }, { x: 0.5, art: "low", front: true }] },
]);

/**
 * 長さの単位は 16 ドットの絵の 1 ドット（大きい敵は体に合わせて広げる）。
 * base 炎の下端の高さ（体の高さに対する割合）、frameMs 1 コマの長さ、
 * embers 火の粉: 上がりきるまで riseMs、base から rise だけ上がる（割合）、band 体の左右の端の内側・out 外側で出る幅（割合。顔の前を通さない）、size 大きさ、
 * up 段階が上がった瞬間: 長さと、伸びる倍率（height 後ろの炎・behind 前の炎の後ろで上がる炎・front 前の炎・width 幅）、again +3 のままかけ直したとき: 長さと、横に揺れる幅・回数
 */
export const BURN_AURA = Object.freeze({
  base: 0.94, frameMs: 150,
  embers: Object.freeze({ color: COLOR.hot, riseMs: 900, rise: 0.75, band: 0.05, out: 0.2, size: 1 }),
  up: Object.freeze({ duration: 520, height: 2, behind: 3.4, front: 1.1, width: 1.4 }),
  again: Object.freeze({ duration: 300, sway: 1, times: 2 }),
});
