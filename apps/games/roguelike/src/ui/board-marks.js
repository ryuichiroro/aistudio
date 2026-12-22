// 盤面に重ねる印（GD 27 章）: 床のアイテムの影ときらめき、敵・仲間・申し出中の足元の印（GD 39.2・219）、スキルの範囲。canvas に描くだけ。
import { ALLY_RING, FOE_FOOT, ITEM_MARK, OFFER_FOOT, SKILL_PREVIEW } from "../data/board-view.js";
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
 * @param {Point} foot 足元の中心（デバイスピクセル）
 * @param {number} cell 駒の占有範囲の一辺
 * @param {number} scale 1 ドットの大きさ
 * @param {boolean} front
 */
export function drawAllyRing(ctx, foot, cell, scale, front) {
  const r = ALLY_RING;
  const line = r.width * scale;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, (cell * r.w - line) / 2, (cell * r.h - line) / 2, 0, 0, front ? Math.PI : Math.PI * 2);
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

/** 足元の印の種類 @typedef {"foe" | "ally" | "offer"} FootMark */

/**
 * 駒の足元に出す印。アイテムに化けている・土の中の敵には出さない（倒せない影には、本体と同じ印を出す）。申し出中・仲間・敵のどれでもなければ null。
 * @param {Pick<import("../core/reduce.js").GameState, "allies" | "monsters" | "offer">} state
 * @param {object} unit state の中の仲間・モンスター・申し出
 * @returns {FootMark | null}
 */
export function footMark(state, unit) {
  if (unit === state.offer) return "offer";
  if (state.allies.some((a) => a === unit)) return "ally";
  const m = state.monsters.find((x) => x === unit);
  return m && !m.disguised && !m.under ? "foe" : null;
}

/** 敵の足元の両隅の三角。絵やオーラのあとに描く @param {CanvasRenderingContext2D} ctx @param {number} left @param {number} top 駒の左上 @param {number} body 駒の占有範囲の一辺 @param {number} scale */
export function drawFoeFoot(ctx, left, top, body, scale) {
  const f = FOE_FOOT;
  const bottom = top + body - f.up * scale;
  for (const side of [-1, 1]) {
    const edge = side < 0 ? left + scale / 2 : left + body - scale / 2;
    ctx.beginPath();
    ctx.moveTo(edge, bottom - f.h * scale);
    ctx.lineTo(edge, bottom);
    ctx.lineTo(edge - side * f.w * scale, bottom);
    ctx.closePath();
    ctx.strokeStyle = f.rim;
    ctx.lineWidth = scale * 1.5;
    ctx.stroke();
    ctx.fillStyle = f.color;
    ctx.fill();
  }
}

/** 申し出中の切れ目のある輪と、頭の上のハート @param {CanvasRenderingContext2D} ctx @param {Point} foot 足元の中心 @param {Point} head 頭の上 @param {number} cell @param {number} scale */
export function drawOfferFoot(ctx, foot, head, cell, scale) {
  const { color, rim, dash, heart } = OFFER_FOOT;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, (cell * ALLY_RING.w - scale) / 2, (cell * ALLY_RING.h - scale) / 2, 0, 0, Math.PI * 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = scale * 2.5;
  ctx.stroke();
  ctx.setLineDash([dash * scale, dash * scale]);
  ctx.strokeStyle = color;
  ctx.lineWidth = scale * 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
  const [left, top] = [Math.round(head.x - (heart[0].length / 2) * scale), Math.round(head.y - heart.length * scale)];
  const dots = (/** @type {number} */ grow) => heart.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") ctx.fillRect(left + x * scale - grow, top + y * scale - grow, scale + grow * 2, scale + grow * 2); }));
  ctx.fillStyle = rim;
  dots(scale);
  ctx.fillStyle = color;
  dots(0);
}

/**
 * ときどき光るきらめき（斜めの短い光の筋）。光る時刻はマスの座標でずらす。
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
  const [left, top] = [Math.round(at.x * cell + cell * g.x), Math.round(at.y * cell + cell * g.y)];
  for (let i = 0; i < g.size; i++) ctx.fillRect(left + (i - g.size / 2) * scale, top - (i - g.size / 2) * scale, scale * 1.5, scale);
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
