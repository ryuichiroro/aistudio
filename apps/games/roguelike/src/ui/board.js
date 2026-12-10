// 盤面をドット絵で canvas に描く。描画のみ。
import { pickFrame } from "@kit/pixel";
import { SPRITE_SIZE, IDLE_FRAME_MS, TILE_PALETTES, TILE_SPRITES, PLAYER, MONSTER_SPRITES, ITEM_SPRITES } from "../data/sprites/index.js";
import { UNKNOWN_COLOR, BOARD_SCALE, ALLY_MARK } from "../data/view.js";
import { visibleIndices } from "../core/vision.js";
import { spriteCanvas, makePixelated } from "./sprite-cache.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

/**
 * 盤面の canvas と、state を描く関数、画面上の位置からマスを引く関数を作る。
 * @returns {{ element: HTMLCanvasElement, draw: (state: GameState, timeMs: number) => void, cellAt: (state: GameState, clientX: number, clientY: number) => import("@kit/grid").Point }}
 */
export function createBoard() {
  const element = document.createElement("canvas");
  element.style.display = "block";
  element.style.margin = "0.5em 0";
  makePixelated(element);
  const ctx = element.getContext("2d");
  if (!ctx) throw new Error("createBoard: 2d context を取得できません");

  return {
    element,
    draw(state, timeMs) {
      const { width, height } = state.map;
      const scale = fitScale(width * SPRITE_SIZE);
      const cell = SPRITE_SIZE * scale;
      if (element.width !== width * cell || element.height !== height * cell) {
        element.width = width * cell;
        element.height = height * cell;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = UNKNOWN_COLOR;
      ctx.fillRect(0, 0, element.width, element.height);

      const visible = new Set(visibleIndices(state.map, state.player));
      for (let i = 0; i < state.map.tiles.length; i++) {
        const isVisible = visible.has(i);
        if (!isVisible && state.seen[i] !== 1) continue;
        const x = i % width;
        const y = Math.floor(i / width);
        const palette = isVisible ? TILE_PALETTES.lit : TILE_PALETTES.seen;
        ctx.drawImage(spriteCanvas(tileVariant(state.map.tiles[i], x, y), palette, scale), x * cell, y * cell);
      }

      /** @param {readonly Pixmap[]} frames @param {Palette} palette @param {number} x @param {number} y */
      const drawActor = (frames, palette, x, y) => {
        if (!visible.has(y * width + x)) return;
        ctx.drawImage(spriteCanvas(pickFrame(frames, timeMs, IDLE_FRAME_MS), palette, scale), x * cell, y * cell);
      };
      for (const it of state.items) {
        if (!visible.has(it.y * width + it.x)) continue;
        const sprite = ITEM_SPRITES[it.kind];
        ctx.drawImage(spriteCanvas(sprite.rows, sprite.palette, scale), it.x * cell, it.y * cell);
      }
      for (const m of state.monsters) {
        const sprite = MONSTER_SPRITES[m.species];
        drawActor(sprite.frames, m.shiny ? sprite.shinyPalette : sprite.palette, m.x, m.y);
      }
      for (const a of state.allies) {
        const sprite = MONSTER_SPRITES[a.species];
        drawActor(sprite.frames, a.shiny ? sprite.shinyPalette : sprite.palette, a.x, a.y);
        if (!visible.has(a.y * width + a.x)) continue;
        ctx.fillStyle = ALLY_MARK.color;
        ctx.fillRect(a.x * cell, a.y * cell, ALLY_MARK.size * scale, ALLY_MARK.size * scale);
      }
      drawActor(PLAYER.frames, PLAYER.palette, state.player.x, state.player.y);
    },
    cellAt(state, clientX, clientY) {
      const rect = element.getBoundingClientRect();
      return {
        x: Math.floor(((clientX - rect.left) / rect.width) * state.map.width),
        y: Math.floor(((clientY - rect.top) / rect.height) * state.map.height),
      };
    },
  };
}

/**
 * 画面幅に収まる最大の整数倍率（BOARD_SCALE の範囲）。
 * @param {number} baseWidth 1 倍のときの幅（px）
 * @returns {number}
 */
function fitScale(baseWidth) {
  const available = document.documentElement.clientWidth - BOARD_SCALE.margin;
  const fit = Math.floor(available / baseWidth);
  return Math.min(BOARD_SCALE.max, Math.max(BOARD_SCALE.min, fit));
}

/**
 * マスの模様違いを座標から決める（同じマスは常に同じ模様）。
 * @param {number} tile
 * @param {number} x
 * @param {number} y
 * @returns {Pixmap}
 */
function tileVariant(tile, x, y) {
  const variants = TILE_SPRITES[tile];
  const hash = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
  return variants[hash % variants.length];
}
