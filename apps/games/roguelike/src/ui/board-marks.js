// 盤面に重ねる印（GD 27 章）: 床のアイテムの影ときらめき、仲間の足元の輪（GD 39.2）、スキルの範囲。canvas に描くだけ。
import { ALLY_RING, ITEM_MARK, SKILL_PREVIEW } from "../data/board-view.js";
import { cellHash } from "./scenery.js";

/** @typedef {import("@kit/grid").Point} Point */

/**
 * アイテムの下に小さな影（横長の楕円）を描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left マスの左上（デバイスピクセル）
 * @param {number} top
 * @param {number} cell 1 マスの大きさ
 */
export function drawItemShadow(ctx, left, top, cell) {
  const s = ITEM_MARK.shadow;
  ctx.globalAlpha = s.alpha;
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.ellipse(left + cell / 2, top + cell * s.y, (cell * s.width) / 2, (cell * s.height) / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * 仲間の足元の輪。絵の前に全体（front: false）、絵のあとに手前の半分（front: true）を描くと、輪の中に立って見える。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left マスの左上（デバイスピクセル）
 * @param {number} top
 * @param {number} cell 1 マスの大きさ
 * @param {number} scale 1 ドットの大きさ
 * @param {boolean} front
 */
export function drawAllyRing(ctx, left, top, cell, scale, front) {
  const r = ALLY_RING;
  const line = r.width * scale;
  ctx.beginPath();
  ctx.ellipse(left + cell / 2, top + cell * r.y, (cell * r.w - line) / 2, (cell * r.h - line) / 2, 0, 0, front ? Math.PI : Math.PI * 2);
  if (!front) {
    ctx.globalAlpha = r.fill;
    ctx.fillStyle = r.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = r.rim;
  ctx.lineWidth = line + scale;
  ctx.stroke();
  ctx.strokeStyle = r.color;
  ctx.lineWidth = line;
  ctx.stroke();
}

/**
 * ときどき光るきらめき（十字の小さな光）。光る時刻はマスの座標でずらす。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} at アイテムのマス
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 */
export function drawItemGlint(ctx, at, cell, scale, timeMs) {
  const g = ITEM_MARK.glint;
  const phase = (timeMs + (cellHash(at.x, at.y, 9) % g.everyMs)) % g.everyMs;
  if (phase >= g.glintMs) return;
  const t = phase / g.glintMs;
  ctx.globalAlpha = Math.sin(t * Math.PI);
  ctx.fillStyle = g.color;
  const d = scale * g.size;
  const cx = Math.round(at.x * cell + cell * g.x);
  const cy = Math.round(at.y * cell + cell * g.y);
  ctx.fillRect(cx - d / 2, cy - d * 1.5, d, d * 3);
  ctx.fillRect(cx - d * 1.5, cy - d / 2, d * 3, d);
  ctx.globalAlpha = 1;
}

/**
 * スキルの範囲のマスをうっすら塗り、外周に細い縁を付ける。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Point[]} cells
 * @param {number} cell
 * @param {number} scale
 */
export function drawPreview(ctx, cells, cell, scale) {
  const has = new Set(cells.map((c) => `${c.x},${c.y}`));
  const inside = (/** @type {number} */ x, /** @type {number} */ y) => has.has(`${x},${y}`);
  ctx.fillStyle = SKILL_PREVIEW.color;
  for (const c of cells) {
    ctx.globalAlpha = SKILL_PREVIEW.alpha;
    ctx.fillRect(c.x * cell, c.y * cell, cell, cell);
    ctx.globalAlpha = SKILL_PREVIEW.edgeAlpha;
    const w = scale;
    if (!inside(c.x, c.y - 1)) ctx.fillRect(c.x * cell, c.y * cell, cell, w);
    if (!inside(c.x, c.y + 1)) ctx.fillRect(c.x * cell, (c.y + 1) * cell - w, cell, w);
    if (!inside(c.x - 1, c.y)) ctx.fillRect(c.x * cell, c.y * cell, w, cell);
    if (!inside(c.x + 1, c.y)) ctx.fillRect((c.x + 1) * cell - w, c.y * cell, w, cell);
  }
  ctx.globalAlpha = 1;
}
