// 盤面をドット絵で canvas に描く。描画のみ。
import { pickFrame } from "@kit/pixel";
import { SPRITE_SIZE, IDLE_FRAME_MS, TILE_PALETTES, TILE_SPRITES, PLAYER, MONSTER_SPRITES, ITEM_SPRITES } from "../data/sprites/index.js";
import { UNKNOWN_COLOR, BOARD_VIEW, ALLY_MARK } from "../data/view.js";
import { fitScale, scrollOffset } from "./camera.js";
import { visibleIndices } from "../core/vision.js";
import { spriteCanvas, makePixelated } from "./sprite-cache.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

/**
 * 盤面を作る。element（枠）を置いた大きさいっぱいに canvas を広げ、プレイヤー中心にスクロールして描く。
 * 拡大率はデバイスピクセルで整数倍なのでぼけない。枠の大きさが変わったら onResize を呼ぶ。
 * @param {() => void} onResize 枠の大きさが変わったとき（描き直しを頼む）
 * @returns {{ element: HTMLElement, draw: (state: GameState, timeMs: number) => void, cellAt: (clientX: number, clientY: number) => import("@kit/grid").Point }} cellAt は最後に描いた範囲で引く
 */
export function createBoard(onResize) {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "relative", overflow: "hidden", background: UNKNOWN_COLOR, minWidth: "0", minHeight: "0" });
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", display: "block" });
  makePixelated(canvas);
  element.append(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("createBoard: 2d context を取得できません");
  new ResizeObserver(onResize).observe(element);
  /** 最後に描いたときのスクロール位置と 1 マスの大きさ（デバイスピクセル）、CSS px あたりのデバイスピクセル */
  let view = { ox: 0, oy: 0, cell: SPRITE_SIZE, ratio: 1 };

  return {
    element,
    draw(state, timeMs) {
      const { width, height } = state.map;
      const ratio = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.floor(element.clientWidth * ratio));
      const h = Math.max(1, Math.floor(element.clientHeight * ratio));
      const scale = fitScale(w, h, SPRITE_SIZE, BOARD_VIEW.minCells, (BOARD_VIEW.maxCellPx * ratio) / SPRITE_SIZE);
      const cell = SPRITE_SIZE * scale;
      view = { ox: scrollOffset(state.player.x, cell, w, width), oy: scrollOffset(state.player.y, cell, h, height), cell, ratio };
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${w / ratio}px`;
        canvas.style.height = `${h / ratio}px`;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = UNKNOWN_COLOR;
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(1, 0, 0, 1, -view.ox, -view.oy);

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
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.floor(((clientX - rect.left) * view.ratio + view.ox) / view.cell),
        y: Math.floor(((clientY - rect.top) * view.ratio + view.oy) / view.cell),
      };
    },
  };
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
