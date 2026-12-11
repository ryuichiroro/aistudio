// 女王マユラギア（マユラギアの 3 つ目の形態）の絵。羽化した姿の絵を、女王の色（紫と金）で描く。大ボスは色違いにならないので shinyPalette は同じ。
import { MAYUNONUSHI2_SPRITE } from "./mayunonushi2.js";

const palette = Object.freeze({
  ".": null, k: "#140c18", e: "#ffd34a", w: "#fff4e0", f: "#6a3a8a", F: "#a04ac0", l: "#d8a0e8", p: "#ffd34a", d: "#3a2a44",
});

export const MAYUQUEEN_SPRITE = Object.freeze({ ...MAYUNONUSHI2_SPRITE, palette, shinyPalette: palette });
