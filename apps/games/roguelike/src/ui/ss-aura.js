// SS ランクのオーラ（GD 191 章）: 炎の形・火の粉の位置の計算と、盤面（canvas）への描画。カードの絵は ss-aura-dom.js。描画のみ。
import { outlineOutside } from "@kit/pixel";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { SS_AURA, SS_PARTS } from "../data/ss-aura.js";
import { drawMotes } from "./rank-aura.js";
import { cellHash } from "./scenery.js";
import { spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {keyof typeof SS_PARTS} Quality */
/** @typedef {{ canvas: HTMLCanvasElement, side: number, top: number }} Flame 1 ドット 1px の炎。side・top は元の絵の左上までの余白（元の絵のドット） */

/** 炎だけを残す（体の色をすべて透明にする） @param {{ rows: Pixmap, palette: Palette }} art @param {Palette} body @returns {{ rows: Pixmap, palette: Palette }} */
const edgeOnly = (art, body) => ({ rows: art.rows, palette: Object.fromEntries(Object.entries(art.palette).map(([k, v]) => [k, k in body ? null : v])) });

/** @param {Pixmap} rows @param {Palette} palette @param {string} color @param {number} width */
function thicken(rows, palette, color, width) {
  let art = { rows, palette };
  for (let i = 0; i < width; i++) art = outlineOutside(art.rows, art.palette, color);
  return art;
}

/** 列ごとの炎の先の長さ（0〜1）。コマを一巡すると元に戻る @param {number} x @param {number} frame */
function lick(x, frame) {
  const turn = (frame / SS_AURA.flame.frames) * Math.PI * 2;
  return Math.max(0, 0.45 + 0.35 * Math.sin(x * 1.9 + turn) + 0.25 * Math.sin(x * 0.8 - turn * 2));
}

/**
 * 絵の輪郭から炎の形を作る。core は体に沿う明るい縁、outer は外側の炎（各列のいちばん上を伸ばす）。どちらも体の部分は透明。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @param {number} frame 0 から SS_AURA.flame.frames - 1
 * @returns {{ core: { rows: Pixmap, palette: Palette }, outer: { rows: Pixmap, palette: Palette }, coreSide: number, side: number, top: number }} side・top は元の絵の左上までの余白
 */
export function flameArt(rows, palette, frame) {
  const f = SS_AURA.flame;
  const unit = Math.max(1, Math.round([...rows[0]].length / SPRITE_SIZE)); // 細かい絵でも、体に対する炎の太さをそろえる
  const coreSide = f.coreWidth * unit;
  const side = coreSide + f.width * unit;
  const core = thicken(rows, palette, f.core, coreSide);
  const outer = thicken(rows, palette, f.color, side);
  const width = [...outer.rows[0]].length;
  const blank = Object.keys(outer.palette).find((k) => outer.palette[k] === null) ?? ".";
  const grid = [...Array.from({ length: f.tongue * unit }, () => Array(width).fill(blank)), ...outer.rows.map((r) => [...r])];
  for (let x = 0; x < width; x++) {
    const y = grid.findIndex((r) => outer.palette[r[x]] !== null);
    if (y < 0) continue;
    const reach = Math.min(y, Math.round(lick(Math.floor(x / unit), frame) * f.tongue * unit));
    for (let i = 1; i <= reach; i++) grid[y - i][x] = grid[y][x];
  }
  return { core: edgeOnly(core, palette), outer: edgeOnly({ rows: grid.map((r) => r.join("")), palette: outer.palette }, palette), coreSide, side, top: side + f.tongue * unit };
}

/** @type {WeakMap<Pixmap, Flame[]>} */
const flames = new WeakMap();

/**
 * 炎の 1 コマ（キャッシュ済み）。
 * @param {Pixmap} rows
 * @param {Palette} palette
 * @param {number} frame
 * @returns {Flame}
 */
export function flameCanvas(rows, palette, frame) {
  let made = flames.get(rows);
  if (!made) { made = []; flames.set(rows, made); }
  if (made[frame]) return made[frame];
  const { core, outer, coreSide, side, top } = flameArt(rows, palette, frame);
  const canvas = document.createElement("canvas");
  canvas.width = [...outer.rows[0]].length;
  canvas.height = outer.rows.length;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.globalAlpha = SS_AURA.flame.alpha;
  ctx.drawImage(spriteCanvas(outer.rows, outer.palette, 1), 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(spriteCanvas(core.rows, core.palette, 1), side - coreSide, top - coreSide);
  return (made[frame] = { canvas, side, top });
}

/**
 * その時刻に散っている火の粉。通常の演出のときだけで、軽量・OFF と「動きを減らす」では出ない。
 * @param {number} seed 個体ごとにずらす元になる数
 * @param {number} timeMs
 * @param {Quality} quality
 * @param {boolean} reduced 動きを減らす
 * @returns {import("./rank-aura.js").Mote[]}
 */
export function ssEmbers(seed, timeMs, quality, reduced) {
  if (reduced || !SS_PARTS[quality].embers) return [];
  const e = SS_AURA.embers;
  return Array.from({ length: e.count }, (_, i) => {
    const clock = timeMs + (i * e.cycleMs) / e.count + (cellHash(seed, i, 7) % e.cycleMs);
    const t = (clock % e.cycleMs) / e.riseMs;
    const x = 0.1 + (cellHash(seed + i, Math.floor(clock / e.cycleMs), 13) % 800) / 1000;
    return { x: x + e.drift * Math.sin(t * Math.PI * 2 + i), y: e.bottom - e.rise * t, size: t < 0.5 ? e.size : 1, alpha: 1 - t };
  }).filter((m) => m.alpha > 0);
}

/**
 * 体の後ろに描く分: 足元の金の輪と、脈打つ炎。OFF では輪だけ、「動きを減らす」では止まった炎。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("./actor-draw.js").Figure} figure
 * @param {number} timeMs
 * @param {Quality} quality
 * @param {boolean} reduced
 */
export function drawSsBack(ctx, figure, timeMs, quality, reduced) {
  const { flame, ring } = SS_AURA;
  const { foot, dot } = figure;
  const size = ring[figure.shadowSize];
  ctx.save();
  ctx.globalAlpha = ring.alpha;
  ctx.strokeStyle = ring.color;
  ctx.lineWidth = ring.width * dot;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, ((size.width - ring.width) * dot) / 2, ((size.height - ring.width) * dot) / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (SS_PARTS[quality].flame) {
    const { pulse } = flame;
    const wave = reduced ? 1 : (Math.sin((timeMs / pulse.periodMs) * Math.PI * 2) + 1) / 2;
    const f = flameCanvas(figure.rows, figure.palette, reduced ? 0 : Math.floor(timeMs / flame.frameMs) % flame.frames);
    ctx.globalAlpha = pulse.min + (pulse.max - pulse.min) * wave;
    ctx.drawImage(f.canvas, figure.left - f.side * figure.dotX, figure.top - f.top * figure.dotY, f.canvas.width * figure.dotX, f.canvas.height * figure.dotY);
  }
  ctx.restore();
}

/**
 * 体の前に描く分: 上へ散る火の粉。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} seed
 * @param {number} left 占有範囲の左上（デバイスピクセル）
 * @param {number} top
 * @param {number} size 占有範囲の 1 辺
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 * @param {Quality} quality
 * @param {boolean} reduced
 */
export function drawSsFront(ctx, seed, left, top, size, scale, timeMs, quality, reduced) {
  drawMotes(ctx, ssEmbers(seed, timeMs, quality, reduced), left, top, size, scale, { moteColor: SS_AURA.embers.color });
}
