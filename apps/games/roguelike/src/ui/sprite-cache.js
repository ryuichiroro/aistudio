// 絵を拡大済みの canvas にして使い回す。同じ絵・同じパレット・同じ倍率なら 1 回だけ作る。
import { createSpriteCanvas } from "@kit/pixel";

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
 * 拡大した canvas を CSS でさらに広げてもぼけないようにする。
 * @param {HTMLElement} element
 */
export function makePixelated(element) {
  element.style.imageRendering = "pixelated";
}
