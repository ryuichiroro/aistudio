// 盤面をドット絵で canvas に描く（ボス部屋の絵・大きなボスとオーラ・演出を含む）。描画のみ。
import { pickFrame } from "@kit/pixel";
import { pointToCell } from "@kit/input";
import { SPRITE_SIZE, IDLE_FRAME_MS, TILE_PALETTES, TILE_SPRITES, MONSTER_SPRITES, ITEM_SPRITES, SEAL_SPRITE } from "../data/sprites/index.js";
import { UNKNOWN_COLOR, BOARD_VIEW, ALLY_MARK } from "../data/view.js";
import { fitScale, scrollOffset } from "./camera.js";
import { visibleIndices } from "../core/vision.js";
import { stairsSealed } from "../core/units.js";
import { TILE } from "../data/dungeon.js";
import { spriteCanvas, makePixelated, whitePalette } from "./sprite-cache.js";
import { bossTileLayers } from "./boss-room.js";
import { drawAura, drawFlash, drawOverlays } from "./fx-draw.js";
import { speciesById } from "../data/monsters.js";
import { FX } from "../data/fx.js";
import { heroImage, heroFrame, nextMotion } from "./hero.js";
import { drawGearMarks } from "./gear-marks.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("./fx.js").FxFrame} FxFrame */

/**
 * 盤面を作る。element（枠）を置いた大きさいっぱいに canvas を広げ、プレイヤー中心にスクロールして描く。
 * 拡大率はデバイスピクセルで整数倍なのでぼけない。枠の大きさが変わったら onResize を呼ぶ。
 * @param {() => void} onResize 枠の大きさが変わったとき（描き直しを頼む）
 * @returns {{ element: HTMLElement, draw: (state: GameState, timeMs: number, fx: FxFrame | null, facing: import("@kit/grid").Dir) => void, cellAt: (clientX: number, clientY: number) => import("@kit/grid").Point }}
 * draw の fx はその時刻の演出（なければ null）、facing は主人公の向き。cellAt は最後に描いた範囲で引く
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
  /** 主人公の動いた時刻 @type {import("./hero.js").HeroMotion | null} */
  let motion = null;

  return {
    element,
    draw(state, timeMs, fx, facing) {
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
      const shake = fx ? fx.shake : { x: 0, y: 0 };
      ctx.setTransform(1, 0, 0, 1, Math.round(-view.ox + shake.x * cell), Math.round(-view.oy + shake.y * cell));

      const visible = new Set(visibleIndices(state.map, state.player));
      const sealed = stairsSealed(state);
      for (let i = 0; i < state.map.tiles.length; i++) {
        const isVisible = visible.has(i);
        if (!isVisible && state.seen[i] !== 1) continue;
        const x = i % width;
        const y = Math.floor(i / width);
        const boss = state.bossRoom && bossTileLayers(state.bossRoom, state.map.tiles[i], x, y, isVisible, timeMs);
        if (boss) { for (const l of boss) ctx.drawImage(spriteCanvas(l.rows, l.palette, scale), x * cell, y * cell); continue; }
        const palette = isVisible ? TILE_PALETTES.lit : TILE_PALETTES.seen;
        ctx.drawImage(spriteCanvas(tileVariant(state.map.tiles[i], x, y), palette, scale), x * cell, y * cell);
        if (sealed && state.map.tiles[i] === TILE.stairs) {
          ctx.drawImage(spriteCanvas(SEAL_SPRITE.rows, isVisible ? SEAL_SPRITE.palettes.lit : SEAL_SPRITE.palettes.seen, scale), x * cell, y * cell);
        }
      }

      /**
       * 駒を描く。演出の踏み込みでずらし、点滅中は白く描く。big 倍の大きさなら足元をマスにそろえる。
       * @param {readonly Pixmap[]} frames @param {Palette} palette @param {number} x @param {number} y @param {string} key @param {number} [big]
       */
      const drawActor = (frames, palette, x, y, key, big = 1) => {
        if (!visible.has(y * width + x)) return;
        const o = fx?.offsets[key] ?? { x: 0, y: 0 };
        const pal = fx?.blinks[key] ? whitePalette(palette) : palette;
        const px = Math.round((x + o.x - (big - 1) / 2) * cell);
        const py = Math.round((y + o.y - (big - 1)) * cell);
        ctx.drawImage(spriteCanvas(pickFrame(frames, timeMs, IDLE_FRAME_MS), pal, scale * big), px, py);
      };
      for (const it of state.items) {
        if (!visible.has(it.y * width + it.x)) continue;
        const sprite = ITEM_SPRITES[it.kind];
        ctx.drawImage(spriteCanvas(sprite.rows, sprite.palette, scale), it.x * cell, it.y * cell);
      }
      for (const m of state.monsters) {
        const sprite = MONSTER_SPRITES[m.species];
        const isBoss = speciesById(m.species).boss === true;
        if (isBoss && visible.has(m.y * width + m.x)) drawAura(ctx, m, cell, timeMs);
        drawActor(sprite.frames, m.shiny ? sprite.shinyPalette : sprite.palette, m.x, m.y, String(m.id), isBoss || m.home ? FX.bossScale : 1);
      }
      for (const a of state.allies) {
        const sprite = MONSTER_SPRITES[a.species];
        drawActor(sprite.frames, a.shiny ? sprite.shinyPalette : sprite.palette, a.x, a.y, String(a.id));
        if (!visible.has(a.y * width + a.x)) continue;
        ctx.fillStyle = ALLY_MARK.color;
        ctx.fillRect(a.x * cell, a.y * cell, ALLY_MARK.size * scale, ALLY_MARK.size * scale);
        drawGearMarks(ctx, a.equipment, a.x * cell, a.y * cell, cell, scale);
      }
      const lunge = fx?.offsets.player;
      motion = nextMotion(motion, state.player, timeMs);
      const { pose, index } = heroFrame(motion, timeMs, lunge !== undefined);
      const hero = heroImage(state.player.equipment, facing, pose, index);
      drawActor([hero.rows], hero.palette, state.player.x, state.player.y, "player");
      if (!fx) return;
      drawOverlays(ctx, fx.overlays, cell);
      drawFlash(ctx, fx.flash, w, h);
    },
    cellAt(clientX, clientY) {
      return pointToCell(clientX, clientY, canvas.getBoundingClientRect(), { offsetX: view.ox, offsetY: view.oy, cellSize: view.cell, pixelRatio: view.ratio });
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
