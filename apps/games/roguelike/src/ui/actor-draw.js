import { monsterLook } from "./nushi-look.js";
import { outlineOutside, pickFrame } from "@kit/pixel";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { HERO_LOOK } from "../data/hero-look.js";
import { FX_COLORS } from "../data/fx.js";
import { SPRITE_SIZE, IDLE_FRAME_MS, MONSTER_SPRITES } from "../data/sprites/index.js";
import { dotScale, spriteCanvas, whitePalette } from "./sprite-cache.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

/** @type {WeakMap<Pixmap, { palette: Palette, cell: number, outline: string, canvas: HTMLCanvasElement }[]>} */
const heroCanvases = new WeakMap();

/** 元絵を 1 マスいっぱいに描き（64px のマスで 1 ドットが 2px ちょうど）、足元をマスの下端に揃え、外側にだけ元絵の 1 ドット幅の輪郭を付ける。
 * 輪郭はマスの中だけに出る（足の裏の下と、頭がマスの上端に届く所は切れる）。
 * @param {Pixmap} rows @param {Palette} palette @param {number} cell @param {string} outline */
function heroCell(rows, palette, cell, outline) {
  let entries = heroCanvases.get(rows);
  if (!entries) { entries = []; heroCanvases.set(rows, entries); }
  const cached = entries.find(e => e.palette === palette && e.cell === cell && e.outline === outline);
  if (cached) return cached.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cell;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  const last = rows.findLastIndex(row => [...row].some(dot => palette[dot] !== null));
  const top = cell - Math.round(cell * (last + 1) / rows.length);
  if (outline) {
    const edged = outlineOutside(rows, palette, outline);
    const dot = cell / rows.length, size = cell + dot * 2;
    ctx.drawImage(spriteCanvas(edged.rows, edged.palette, 1), -dot, top - dot, size, size);
  } else ctx.drawImage(spriteCanvas(rows, palette, 1), 0, top, cell, cell);
  entries.push({ palette, cell, outline, canvas });
  return canvas;
}

/**
 * 盤面とプレビューで共通の駒の描画。踏み込みと点滅を同じ時刻で適用する。
 * @param {CanvasRenderingContext2D} ctx @param {number} cell @param {number} timeMs
 * @param {import("./fx.js").FxFrame | null} fx
 */
export function actorPainter(ctx, cell, timeMs, fx) {
  const scale = cell / SPRITE_SIZE;
  /**
   * 駒を描く。演出の踏み込みでずらし、点滅中は白く描く。
   * @param {readonly Pixmap[]} frames @param {Palette} palette @param {number} x @param {number} y @param {string} key @param {number} [size] 体の一辺のマス数（大物は 2 倍で描き、占める 4 マスとぴったり重なる）
   * @param {"plain" | "outline"} [hero] 主人公の 1 マス内の描画。比較時は輪郭だけ外せる
   */
  const drawActor = (frames, palette, x, y, key, size = 1, hero) => {
    const o = fx?.offsets[key] ?? { x: 0, y: 0 };
    const push = fx?.recoil[key];
    const pal = fx?.blinks[key] ? whitePalette(palette) : palette;
    const px = Math.round((x + o.x + (push?.x ?? 0)) * cell);
    const py = Math.round((y + o.y + (push?.y ?? 0)) * cell);
    const rows = pickFrame(frames, timeMs, IDLE_FRAME_MS);
    if (hero) {
      const outline = hero === "plain" ? "" : fx?.blinks[key] ? FX_COLORS.blink : HERO_LOOK.boardOutline;
      ctx.drawImage(heroCell(rows, pal, cell, outline), px, py);
      return;
    }
    if (rows.length === SPRITE_SIZE + NUSHI_PAD.top) { // ぬしの絵は、角の分だけ体のマスの外へはみ出す（GD 88 章）
      ctx.drawImage(spriteCanvas(rows, pal, scale * size), px - NUSHI_PAD.side * scale * size, py - NUSHI_PAD.top * scale * size);
      return;
    }
    ctx.drawImage(spriteCanvas(rows, pal, dotScale(rows, scale * size)), px, py, cell * size, cell * size);
  };
  /** @param {(p:import("@kit/grid").Point)=>boolean} [visible] */
  function drawFallen(visible) {
    for (const fallen of fx?.overlays ?? []) { // 倒れた大ボス（やられのコマ）
      const e = fallen.effect;
      if (e.kind !== "fallen" || (visible && !visible(e.at))) continue;
      if (e.waiting) {
        const look = monsterLook(e);
        drawActor(look.frames, look.palette, e.at.x - (e.size - 1) / 2, e.at.y - (e.size - 1) / 2, "fallen", e.size);
        continue;
      }
      const down = MONSTER_SPRITES[e.species]?.down;
      if (down) ctx.drawImage(spriteCanvas(down, MONSTER_SPRITES[e.species].palette, dotScale(down, scale * e.size)), (e.at.x - (e.size - 1) / 2) * cell, (e.at.y - (e.size - 1) / 2) * cell, cell * e.size, cell * e.size);
    }
  }
  return { drawActor, drawFallen };
}
