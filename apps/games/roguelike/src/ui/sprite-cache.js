// 絵を拡大済みの canvas にして使い回す。同じ絵・同じパレット・同じ倍率なら 1 回だけ作る。
import { createSpriteCanvas } from "@kit/pixel";
import { FX_COLORS } from "../data/fx.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

/** @type {WeakMap<Pixmap, WeakMap<Palette, Map<number, HTMLCanvasElement>>>} */
const cache = new WeakMap();

/**
 * 絵を scale 倍で描いた canvas（キャッシュ済み）。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @param {number} scale 1 以上の整数
 * @returns {HTMLCanvasElement}
 */
export function spriteCanvas(rows, palette, scale) {
  let byPalette = cache.get(rows);
  if (!byPalette) { byPalette = new WeakMap(); cache.set(rows, byPalette); }
  let byScale = byPalette.get(palette);
  if (!byScale) { byScale = new Map(); byPalette.set(palette, byScale); }
  let canvas = byScale.get(scale);
  if (!canvas) { canvas = createSpriteCanvas(rows, palette, scale); byScale.set(scale, canvas); }
  return canvas;
}

/**
 * 16 ドットの絵を scale 倍で描くときと同じ大きさになる倍率（32 ドットの大ボスの絵なら半分。端数は切り上げ、描くときに縮める）。
 * @param {Pixmap} rows
 * @param {number} scale
 * @returns {number} 1 以上の整数
 */
export function dotScale(rows, scale) {
  return Math.max(1, Math.ceil((scale * SPRITE_SIZE) / rows.length));
}

/** @type {WeakMap<Palette, Palette>} */
const whites = new WeakMap();

/**
 * 透明以外をすべて白にしたパレット（受けた側の白い点滅）。同じパレットには同じものを返す。
 * @param {Palette} palette
 * @returns {Palette}
 */
export function whitePalette(palette) {
  let white = whites.get(palette);
  if (!white) {
    white = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, v === null ? null : FX_COLORS.blink]));
    whites.set(palette, white);
  }
  return white;
}

/**
 * 拡大した canvas を CSS でさらに広げてもぼけないようにする。
 * @param {HTMLElement} element
 */
export function makePixelated(element) {
  element.style.imageRendering = "pixelated";
}
