// 固有の戦い方の印（GD 164 章）: 床の粘液、点火した敵の残りターン、反撃の構え、付けている面。種族ではなく状態（marks・fuse・stance・mask）で描き分ける。canvas に描くだけ。
import { sizeOf } from "../core/body.js";
import { FOE_MARKS } from "../data/board-view.js";

/** @typedef {import("../core/monster.js").Monster} Monster */

/**
 * 床の粘液（味方のものは色を変える。消える間近は薄くなる）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/midboss-guard.js").Mark} mark
 * @param {number} cell
 */
export function drawSlime(ctx, mark, cell) {
  const s = FOE_MARKS.slime;
  ctx.globalAlpha = mark.t <= s.fadeTurns ? s.fadeAlpha : s.alpha;
  ctx.fillStyle = mark.ours ? s.ours : s.color;
  ctx.beginPath();
  for (const [x, y, r] of s.blobs) {
    ctx.moveTo((mark.x + x + r) * cell, (mark.y + y) * cell);
    ctx.ellipse((mark.x + x) * cell, (mark.y + y) * cell, r * cell, r * s.flat * cell, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * 敵 m の点火（頭上に残りターンの数だけ火の印）・構え（体のまわりの針）・付けている面（頭上の色）。どれでもなければ何も描かない。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Monster} m
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 */
export function drawFoeState(ctx, m, cell, scale) {
  const body = cell * sizeOf(m);
  const cx = m.x * cell + body / 2;
  const cy = m.y * cell + body / 2;
  if (m.stance) {
    const s = FOE_MARKS.stance;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width * scale;
    ctx.beginPath();
    for (let i = 0; i < s.spikes; i++) {
      const a = (i / s.spikes) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * body * s.inner, cy + Math.sin(a) * body * s.inner);
      ctx.lineTo(cx + Math.cos(a) * body * s.outer, cy + Math.sin(a) * body * s.outer);
    }
    ctx.stroke();
  }
  if (m.mask) { // 面の印: 怒りは赤、笑いは緑
    const k = FOE_MARKS.mask;
    const size = k.size * scale;
    ctx.fillStyle = k.rim;
    ctx.fillRect(cx - size / 2 - scale, m.y * cell - size - scale, size + scale * 2, size + scale * 2);
    ctx.fillStyle = k[m.mask];
    ctx.fillRect(cx - size / 2, m.y * cell - size, size, size);
  }
  if (m.fuse) {
    const f = FOE_MARKS.fuse;
    const size = f.size * scale;
    const step = size + f.gap * scale;
    const left = cx - (m.fuse * step - f.gap * scale) / 2;
    for (let i = 0; i < m.fuse; i++) {
      ctx.fillStyle = f.rim;
      ctx.fillRect(left + i * step - scale, m.y * cell - size - scale, size + scale * 2, size + scale * 2);
      ctx.fillStyle = f.color;
      ctx.fillRect(left + i * step, m.y * cell - size, size, size);
    }
  }
}
