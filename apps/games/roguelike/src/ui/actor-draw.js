import { monsterLook } from "./nushi-look.js";
import { pickFrame } from "@kit/pixel";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { SPRITE_SIZE, IDLE_FRAME_MS, MONSTER_SPRITES } from "../data/sprites/index.js";
import { dotScale, spriteCanvas, whitePalette } from "./sprite-cache.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */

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
   */
  const drawActor = (frames, palette, x, y, key, size = 1) => {
    const o = fx?.offsets[key] ?? { x: 0, y: 0 };
    const push = fx?.recoil[key];
    const pal = fx?.blinks[key] ? whitePalette(palette) : palette;
    const px = Math.round((x + o.x + (push?.x ?? 0)) * cell);
    const py = Math.round((y + o.y + (push?.y ?? 0)) * cell);
    const rows = pickFrame(frames, timeMs, IDLE_FRAME_MS);
    if (rows[0].length === SPRITE_SIZE && rows.length > SPRITE_SIZE) {
      // 縦長の絵もマスと同じドット幅で描き、足側をマスの下辺に固定する。
      const img = spriteCanvas(rows, pal, scale * size);
      ctx.drawImage(img, px, py + cell * size - img.height);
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
