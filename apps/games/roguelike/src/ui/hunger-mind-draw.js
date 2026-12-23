// 空腹の幻（骨付き肉）と、震えたあとの汗・吹き出しを canvas に描く（GD 236 章）。描画のみ。
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { MEAT_SPRITE } from "../data/sprites/meat.js";
import { PHANTOM_FX as P } from "../data/hunger-mind.js";
import { sizeOf } from "../core/body.js";
import { spriteCanvas } from "./sprite-cache.js";

/** 仲間の代わりに、同じ場所と大きさで骨付き肉を描く @param {CanvasRenderingContext2D} ctx @param {number} left @param {number} top @param {number} size デバイスピクセル */
export function drawMeat(ctx, left, top, size) {
  ctx.drawImage(spriteCanvas(MEAT_SPRITE.rows, MEAT_SPRITE.palette, size / SPRITE_SIZE), Math.round(left), Math.round(top), size, size);
}

/**
 * 汗と吹き出し。ctx はマップの座標に合わせて動かしておく。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/reduce.js").GameState} state
 * @param {import("./hunger-mind.js").MindFrame} mind
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 */
export function drawMindMarks(ctx, state, mind, cell) {
  const ally = state.allies.find((a) => a.id === mind.id);
  if (!ally || mind.kind === "meat") return;
  const size = sizeOf(ally) * cell;
  const dot = cell / SPRITE_SIZE;
  const [left, top] = [ally.x * cell, ally.y * cell];
  ctx.save();
  if (mind.kind === "shiver") {
    ctx.fillStyle = P.sweatColor;
    ctx.globalAlpha = Math.min(1, (1 - mind.t) * 2);
    const fall = Math.round(mind.t * 4) * dot;
    for (const [x, y] of P.drops) { // しずく: 上が細く、下が丸い
      const [sx, sy] = [Math.round(left + size * x), Math.round(top + size * y + fall)];
      ctx.fillRect(sx, sy, dot, dot);
      ctx.fillRect(sx - dot / 2, sy + dot, dot * 2, dot * 2);
    }
  } else {
    const { paper, ink, font, fontCells, rise } = P.bubbleLook;
    ctx.font = `bold ${Math.round(fontCells * cell)}px ${font}`;
    const w = Math.ceil(ctx.measureText(mind.text).width + cell * 0.3), h = Math.ceil(cell * (fontCells + 0.18));
    const [x, y] = [Math.round(left + size / 2 - w / 2), Math.round(top - cell * rise - h / 2)];
    ctx.fillStyle = paper;
    ctx.fillRect(x + dot, y, w - dot * 2, h);
    ctx.fillRect(x, y + dot, w, h - dot * 2);
    ctx.fillRect(left + size / 2 - dot, y + h, dot * 2, dot);
    ctx.fillRect(left + size / 2 - dot / 2, y + h + dot, dot, dot);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mind.text, x + w / 2, y + h / 2);
  }
  ctx.restore();
}
