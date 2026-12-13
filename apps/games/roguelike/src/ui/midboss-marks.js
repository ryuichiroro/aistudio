// 中ボス・大ボスのギミックの印（GD 33・34 章）: 床の糸・花の芽・卵、突風をしのげるマス、潜っている土の盛り上がりと浮かぶマスの予告、鏡の向き。canvas に描くだけ。
import { delta } from "@kit/grid";
import { sizeOf } from "../core/body.js";
import { MIDBOSS_MARKS } from "../data/board-view.js";
import { riseCells } from "../core/midboss-burrow.js";
import { galeShelter } from "../core/pillars.js";
import { uniqueMidBoss } from "../data/midbosses.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Monster} Monster */

/**
 * 見えているマスの糸・花の芽と、浮かび上がる予告のマスを描く（駒より先に）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {GameState} state
 * @param {(x: number, y: number) => boolean} isVisible
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 */
export function drawFloorMarks(ctx, state, isVisible, cell, scale, timeMs) {
  for (const k of state.marks ?? []) {
    if (k.kind === "pillar" || !isVisible(k.x, k.y)) continue; // 柱は床の絵と一緒に描く（boss-room.js）
    const cx = k.x * cell + cell / 2;
    const cy = k.y * cell + cell / 2;
    if (k.kind === "web") {
      const w = MIDBOSS_MARKS.web;
      ctx.globalAlpha = w.alpha;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = w.width * scale;
      ctx.beginPath();
      for (let i = 0; i < w.spokes; i++) {
        const a = (i / w.spokes) * Math.PI * 2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * cell * 0.45, cy + Math.sin(a) * cell * 0.45);
      }
      for (let r = 1; r <= w.rings; r++) {
        ctx.moveTo(cx + (cell * 0.45 * r) / (w.rings + 1), cy);
        ctx.arc(cx, cy, (cell * 0.45 * r) / (w.rings + 1), 0, Math.PI * 2);
      }
      ctx.stroke();
    } else if (k.kind === "egg") {
      const e = MIDBOSS_MARKS.egg;
      ctx.globalAlpha = 1;
      ctx.fillStyle = e.color;
      ctx.strokeStyle = k.t <= 2 ? e.ripe : e.rim;
      ctx.lineWidth = scale;
      ctx.beginPath();
      ctx.ellipse(cx, cy + cell * 0.1, cell * e.width, cell * e.height, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const b = MIDBOSS_MARKS.bud;
      const total = uniqueMidBoss("hanamori")?.turns ?? 1;
      ctx.globalAlpha = b.alpha;
      ctx.fillStyle = k.t <= 1 ? b.bloom : b.color;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * b.radius * (1 + (total - k.t) / total), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawShelter(ctx, state, isVisible, cell, scale);
  const r = MIDBOSS_MARKS.rise;
  if (Math.floor(timeMs / r.blinkMs) % 2 === 0) {
    for (const m of state.monsters) {
      if (!m.rise) continue;
      ctx.globalAlpha = r.alpha;
      ctx.fillStyle = r.color;
      for (const c of riseCells(state, m)) if (isVisible(c.x, c.y)) ctx.fillRect(c.x * cell, c.y * cell, cell, cell); // 一撃の当たるマス（GD 127 章）。浮かぶマスは重ねて濃くする
      if (!isVisible(m.rise.x, m.rise.y)) continue;
      ctx.fillRect(m.rise.x * cell, m.rise.y * cell, cell * sizeOf(m), cell * sizeOf(m));
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * 次の突風をしのげるマス（柱の陰）を塗り、風の吹く向きの矢印を描く（GD 105 章）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {GameState} state
 * @param {(x: number, y: number) => boolean} isVisible
 * @param {number} cell
 * @param {number} scale
 */
function drawShelter(ctx, state, isVisible, cell, scale) {
  const dir = state.monsters.find((m) => m.aloft && m.wind)?.wind?.dir;
  if (!dir) return;
  const s = MIDBOSS_MARKS.shelter;
  const v = delta(dir);
  const d = cell * s.length;
  ctx.fillStyle = s.color;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width * scale;
  for (const p of galeShelter(state) ?? []) {
    if (!isVisible(p.x, p.y)) continue;
    ctx.globalAlpha = s.alpha;
    ctx.fillRect(p.x * cell, p.y * cell, cell, cell);
    const tip = { x: p.x * cell + cell / 2 + v.x * d, y: p.y * cell + cell / 2 + v.y * d };
    ctx.globalAlpha = s.line;
    ctx.beginPath();
    ctx.moveTo(tip.x - v.x * d * 2, tip.y - v.y * d * 2);
    ctx.lineTo(tip.x, tip.y);
    ctx.moveTo(tip.x - v.x * d - v.y * d, tip.y - v.y * d - v.x * d);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(tip.x - v.x * d + v.y * d, tip.y - v.y * d + v.x * d);
    ctx.stroke();
  }
}

/**
 * 土に潜っている中ボスの代わりに描く盛り上がり。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Monster} m
 * @param {number} cell
 */
export function drawMound(ctx, m, cell) {
  const d = MIDBOSS_MARKS.mound;
  ctx.globalAlpha = d.alpha;
  ctx.fillStyle = d.color;
  ctx.beginPath();
  const body = cell * sizeOf(m);
  ctx.ellipse(m.x * cell + body / 2, m.y * cell + body * d.y, (body * d.width) / 2, (body * d.height) / 2, 0, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * 鏡の中ボスの向いている側に、光る線を描く（その側からの攻撃ははね返る）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Monster} m
 * @param {number} cell
 * @param {number} scale
 */
export function drawMirror(ctx, m, cell, scale) {
  if (!m.facing) return;
  const f = delta(m.facing);
  const s = MIDBOSS_MARKS.mirror;
  const body = cell * sizeOf(m);
  const cx = m.x * cell + body / 2 + (f.x * body) / 2;
  const cy = m.y * cell + body / 2 + (f.y * body) / 2;
  const half = (body * s.length) / 2;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.width * scale;
  ctx.beginPath();
  ctx.moveTo(cx - f.y * half, cy + f.x * half); // 向きに直交する線
  ctx.lineTo(cx + f.y * half, cy - f.x * half);
  ctx.stroke();
}
