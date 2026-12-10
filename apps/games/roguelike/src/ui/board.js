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
 * 画面に全体が入らないときはプレイヤーを中心にした一部（カメラ）だけを描く。
 * @param {() => number} reservedHeight 盤面以外が使う縦の高さ（px）。盤面の行数を決めるのに使う
 * @returns {{ element: HTMLCanvasElement, draw: (state: GameState, timeMs: number) => void, cellAt: (clientX: number, clientY: number) => import("@kit/grid").Point }} cellAt は最後に描いた範囲で引く
 */
export function createBoard(reservedHeight) {
  const element = document.createElement("canvas");
  element.style.display = "block";
  element.style.margin = "0.5em 0";
  makePixelated(element);
  const ctx = element.getContext("2d");
  if (!ctx) throw new Error("createBoard: 2d context を取得できません");
  /** 最後に描いた範囲（マス） */
  let view = { x: 0, y: 0, cols: 1, rows: 1 };

  return {
    element,
    draw(state, timeMs) {
      const { width, height } = state.map;
      const available = document.documentElement.clientWidth - BOARD_SCALE.margin;
      const scale = Math.min(BOARD_SCALE.max, Math.max(BOARD_SCALE.min, Math.floor(available / (width * SPRITE_SIZE))));
      const cell = SPRITE_SIZE * scale;
      const cols = Math.max(1, Math.min(width, Math.floor(available / cell)));
      const fitRows = Math.floor((window.innerHeight - reservedHeight()) / cell);
      const rows = Math.min(height, Math.max(BOARD_SCALE.minRows, fitRows));
      view = { x: cameraStart(state.player.x, cols, width), y: cameraStart(state.player.y, rows, height), cols, rows };
      if (element.width !== cols * cell || element.height !== rows * cell) {
        element.width = cols * cell;
        element.height = rows * cell;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = UNKNOWN_COLOR;
      ctx.fillRect(0, 0, element.width, element.height);
      ctx.setTransform(1, 0, 0, 1, -view.x * cell, -view.y * cell);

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
    cellAt(clientX, clientY) {
      const rect = element.getBoundingClientRect();
      return {
        x: view.x + Math.floor(((clientX - rect.left) / rect.width) * view.cols),
        y: view.y + Math.floor(((clientY - rect.top) / rect.height) * view.rows),
      };
    },
  };
}

/**
 * カメラの左端（上端）: 中心を pos に合わせ、マップの外に出ないようにする。
 * @param {number} pos
 * @param {number} size 見せるマス数
 * @param {number} total マップのマス数
 * @returns {number}
 */
function cameraStart(pos, size, total) {
  return Math.max(0, Math.min(total - size, pos - Math.floor(size / 2)));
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
