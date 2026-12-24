// 大技だけの形を canvas に描く（GD 249.7）: 集まる粒・光の輪・長い一閃・満月の刃・竜巻・光の柱・炎・号令の輪。値は data/art-fx.js。描画のみ。
import { drawSparks, drawTaper, easeOut, particles } from "@kit/fx";
import { ART_FX } from "../data/art-fx.js";

/** @typedef {import("./art-show.js").ArtEffect} ArtEffect */
/** @typedef {{ ctx: CanvasRenderingContext2D, e: ArtEffect, t: number, cell: number, fade: number, size: number, count: number }} Brush t は形の進み、fade は残りの濃さ、size は大きさの倍率、count は粒の数の倍率 */

const TAU = Math.PI * 2;
/** 1 マスのドット数（drawTaper の単位） */
const DOTS = 16;

/**
 * 原点（マスの中心）に描く。light なら動かさず、同じ形のまま薄れて消える。
 * @param {CanvasRenderingContext2D} ctx @param {ArtEffect} e @param {number} t @param {number} cell @param {number} [count] 粒の数の倍率
 * @returns {number} 描いた粒の数
 */
export function drawArt(ctx, e, t, cell, count = 1) {
  const { still } = ART_FX;
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  return SHAPES[e.shape]({ ctx, e, t: e.light ? still.t : t, cell, fade: e.light ? still.alpha * (1 - t) : 1 - t * t, size: e.size ?? 1, count: e.light ? 0 : count }) ?? 0;
}

/** 太い縁と細い芯の輪 @param {Brush} b @param {number} radius マス @param {number} width マス @param {number} alpha @param {number} [from] @param {number} [to] @param {number} [y] マス @param {number} [flat] 縦のつぶれ */
function ring({ ctx, e, cell }, radius, width, alpha, from = 0, to = TAU, y = 0, flat = 1) {
  for (const [color, w, a] of /** @type {const} */ ([[e.look.main, 1, 0.75], [e.look.core, 0.4, 1]])) {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * a));
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width * w * cell);
    ctx.beginPath();
    ctx.ellipse(0, y * cell, Math.max(0, radius * cell), Math.max(0, radius * cell * flat), 0, from, to);
    ctx.stroke();
  }
}

/** 中心の光の玉 @param {Brush} b @param {number} radius マス @param {number} alpha @param {string} color */
function orb({ ctx, cell }, radius, alpha, color) {
  const r = Math.max(1, radius * cell);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop?.(0, color);
  g.addColorStop?.(1, `${color}00`);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
}

/** 両端の尖った線（縁と芯） @param {Brush} b @param {number} angle @param {number} start マス @param {number} end マス @param {number} width マス @param {number} alpha @param {number} [peak] */
function blade({ ctx, e, cell }, angle, start, end, width, alpha, peak = 0.5) {
  const line = { angle, start: start * DOTS, end: end * DOTS, unit: cell / DOTS, peak };
  for (const [color, w, a] of /** @type {const} */ ([[e.look.main, 2, 0.4], [e.look.main, 1, 0.9], [e.look.core, 0.5, 1]])) {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * a));
    ctx.fillStyle = color;
    drawTaper(ctx, { ...line, width: width * w * DOTS });
  }
}

/** 粒 @param {Brush} b @param {number} count @param {number} distance マス @param {number} size マス */
function sparks({ ctx, e, t, cell, count: rate }, count, distance, size) {
  const n = Math.round(count * rate);
  return n ? drawSparks(ctx, { seed: e.seed, count: n, t, distance: distance * cell, size: size * cell, alpha: 1, colors: [e.look.main, e.look.core, e.look.deep] }) : 0;
}

/** 葉 @param {Brush} b @param {number} x px @param {number} y px @param {number} turn @param {number} length マス */
function leaf({ ctx, cell }, x, y, turn, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(length * cell / 2, 0, length * cell / 2, length * cell / 5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** @type {Record<ArtEffect["shape"], (b: Brush) => number | void>} */
const SHAPES = {
  gather(b) { // 外から主人公へ、速まりながら集まる
    const { ctx, e, t, cell, count } = b;
    const { count: n, radius, size } = ART_FX.gather;
    orb(b, 0.5 + t * 0.7, 0.25 + t * 0.6, e.look.main);
    ring(b, 0.4 + radius * 0.6 * (1 - t), 0.09, t);
    const dots = particles(e.seed, Math.round(n * count), 0.9, radius * cell);
    dots.forEach((p, i) => {
      const k = Math.max(0, 1 - t * t * 1.1 - (i % 4) * 0.05 * t);
      ctx.fillStyle = i % 3 ? e.look.main : e.look.core;
      for (const [back, alpha] of [[0, 1], [0.12, 0.55], [0.24, 0.25]]) { // 尾
        const s = Math.max(1, Math.round(size * cell * (1 - back * 2)));
        ctx.globalAlpha = alpha * Math.min(1, t * 4);
        ctx.fillRect(Math.round(p.x * (k + back * t) - s / 2), Math.round(p.y * (k + back * t) - s / 2), s, s);
      }
    });
    return dots.length;
  },
  burst(b) { // 決めの光の輪と粒。光の筋が余韻に残る
    const { e, t, fade, size } = b;
    const { radius, count, size: dot, rays } = ART_FX.burst;
    const reach = easeOut(Math.min(1, t * 1.6));
    orb(b, radius * 0.75 * size, fade * (1 - t) * 0.9, e.look.main);
    ring(b, radius * size * reach, 0.24 * size * (1 - t * 0.8), fade);
    if (t > 0.12) ring(b, radius * size * 0.65 * easeOut((t - 0.12) / 0.88), 0.1, fade * 0.8);
    for (let i = 0; i < rays; i++) blade(b, (e.angle ?? 0) + (i + 0.5) * TAU / rays, 0.25 + reach * 0.5 * size, 0.25 + reach * (i % 2 ? 1.7 : 2.6) * size, 0.13 * size * (1 - t * 0.6), fade, 0.25);
    return sparks(b, count * size, radius * 1.5 * size, dot);
  },
  line(b) { // 銀閃: 盤面を横切る一閃
    const { e, t, fade } = b;
    const { length, width, tilt } = ART_FX.line;
    const sweep = e.light ? 1 : easeOut(Math.min(1, t / 0.2));
    blade(b, (e.angle ?? 0) + tilt, -length / 2, -length / 2 + length * sweep, width * (1 - t * 0.85), fade);
    blade(b, (e.angle ?? 0) + tilt, -length / 3, -length / 3 + length * 0.66 * sweep, width * 2.2 * (1 - t) ** 2, fade * 0.35);
  },
  shatter(b) { // 銀閃: 光が割れて、破片が散る
    const { ctx, e, t, cell, fade } = b;
    const { shards } = ART_FX.line;
    for (const i of [0, 1, 2, 3]) blade(b, i * Math.PI / 2, 0, (i % 2 ? 1.9 : 1.3) * (1 - t * 0.4), 0.2 * (1 - t), fade, 0);
    particles(e.seed, shards, t, 2.1 * cell).forEach((p, i) => {
      const s = cell * (0.12 + (i % 3) * 0.07) * (1 - t * 0.5);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = i % 2 ? e.look.main : e.look.core;
      ctx.translate(p.x, p.y);
      ctx.rotate(i * 2.4 + t * 4);
      ctx.beginPath();
      ctx.moveTo(s * 1.6, 0);
      ctx.lineTo(-s, s * 0.7);
      ctx.lineTo(-s * 0.5, -s * 0.8);
      ctx.fill();
      ctx.restore();
    });
    return shards;
  },
  moon(b) { // 円月: 太い刃が一周し、満月が残る
    const { e, t, fade } = b;
    const { radius, width } = ART_FX.moon;
    const turn = e.light ? 1 : easeOut(Math.min(1, t / 0.55));
    const head = -Math.PI / 2 + TAU * turn;
    orb(b, radius * 1.25, fade * 0.45 * turn, e.look.deep);
    const parts = 14;
    for (let i = 0; i < parts; i++) { // 先ほど太い
      const part = TAU * turn / parts;
      ring(b, radius, width * (0.2 + 0.8 * (i + 1) / parts) * (1 - t * 0.65), fade * (0.35 + 0.65 * (i + 1) / parts), head - TAU * turn + part * i, head - TAU * turn + part * (i + 1));
    }
    return sparks(b, 30, 2.4, 0.16);
  },
  ring(b) { // 円月: 銀色の輪が、外まで広がる
    const { t, fade, size } = b;
    const reach = easeOut(t);
    ring(b, 1.2 + (size - 1.2) * reach, 0.3 * (1 - t * 0.7), fade);
    ring(b, 1 + (size - 1.6) * reach, 0.1, fade * 0.7);
  },
  slash(b) { // 風の連撃: 斜めの長い斬撃
    const { e, t, fade } = b;
    const { length, width } = ART_FX.cross;
    const sweep = e.light ? 1 : easeOut(Math.min(1, t / 0.28));
    blade(b, e.angle ?? 0, -length / 2, -length / 2 + length * sweep, width * (1 - t * 0.7), fade, 0.6);
  },
  tornado(b) { // 風の連撃: 若葉の竜巻が立ち上がる
    const { ctx, e, t, cell, fade, count } = b;
    const { height, radius, turns, coils, leaves } = ART_FX.cross;
    const rise = easeOut(Math.min(1, t * 1.8));
    for (let i = 0; i < coils; i++) {
      const k = i / (coils - 1);
      const from = t * turns * TAU + i * 1.3;
      ring(b, radius * (0.3 + 0.7 * k), 0.2, fade, from, from + Math.PI * 1.35, 0.4 - k * height * rise, 0.32);
    }
    const n = Math.round(leaves * (count || 1));
    for (let i = 0; i < n; i++) {
      const k = ((i / n) + t * 0.6) % 1, turn = i * 2.4 + t * turns * TAU;
      ctx.globalAlpha = fade;
      ctx.fillStyle = i % 3 ? e.look.main : e.look.core;
      leaf(b, Math.cos(turn) * radius * (0.45 + 0.8 * k) * cell, (0.4 - k * height * rise + Math.sin(turn) * 0.2) * cell, turn, 0.36);
    }
    return n;
  },
  wave(b) { // 若葉の息吹: 盤面に広がる波と、舞う葉
    const { ctx, e, t, cell, fade, count } = b;
    const { radius, leaves } = ART_FX.bloom;
    const reach = easeOut(t);
    orb(b, 1 + radius * 0.6 * reach, fade * 0.5, e.look.main);
    for (const i of [0, 1, 2]) ring(b, Math.max(0, radius * reach - i * 0.75), 0.32 - i * 0.09, fade * (1 - i * 0.25));
    const flying = particles(e.seed, Math.round(leaves * count), t, radius * 0.8 * cell);
    flying.forEach((p, i) => {
      ctx.globalAlpha = fade;
      ctx.fillStyle = i % 3 ? e.look.main : e.look.core;
      leaf(b, p.x, p.y, i * 1.9 + t * 5, 0.3);
    });
    return flying.length;
  },
  pillar(b) { // 若葉の息吹: 足元の芽と、光の柱
    const { ctx, e, t, cell, fade, size, count } = b;
    const { pillar, width } = ART_FX.bloom;
    const grow = easeOut(Math.min(1, t * 2.6));
    const foot = 0.42 * cell;
    for (const [w, a, color] of /** @type {const} */ ([[1, 0.28, e.look.main], [0.6, 0.35, e.look.main], [0.25, 0.6, e.look.core]])) {
      ctx.globalAlpha = fade * a;
      ctx.fillStyle = color;
      ctx.fillRect(-width * w * size * cell / 2, foot - pillar * size * grow * cell, width * w * size * cell, pillar * size * grow * cell);
    }
    ring(b, 0.55 * size * grow, 0.09, fade, 0, TAU, 0.42, 0.35);
    ctx.globalAlpha = fade;
    ctx.fillStyle = e.look.main;
    for (const turn of [-2.5, -1.95, -1.2, -0.65]) leaf(b, 0, foot, turn, 0.62 * size * grow);
    const n = Math.round(9 * size * (count));
    for (let i = 0; i < n; i++) { // 立ちのぼる粒
      const s = Math.max(1, Math.round(cell * 0.09));
      ctx.fillStyle = i % 2 ? e.look.core : e.look.main;
      ctx.fillRect(Math.round(Math.sin(i * 2.4) * width * 0.6 * size * cell), Math.round(foot - ((i / n + t) % 1) * pillar * size * cell), s, s);
    }
    return n;
  },
  pulse(b) { // 群れの鼓動: 太い輪
    const { e, t, fade, size } = b;
    const reach = easeOut(t);
    orb(b, 0.8 + size * 0.45 * reach, fade * 0.6, e.look.deep);
    ring(b, size * reach, 0.42 * (1 - t * 0.7), fade);
    ring(b, size * 0.7 * reach, 0.16, fade * 0.7);
    return sparks(b, size * 6, size * 0.9, 0.17);
  },
  flame(b) { // 群れの鼓動: 足元から立つ炎
    const { ctx, e, t, cell, fade, count } = b;
    const { tongues, height } = ART_FX.beat;
    const grow = Math.min(1, t * 5);
    orb(b, 0.85, fade * 0.6, e.look.main);
    for (let i = 0; i < tongues; i++) {
      const k = i / (tongues - 1) * 2 - 1;
      const tall = height * (1 - Math.abs(k) * 0.45) * (0.8 + 0.2 * Math.sin(t * 22 + i * 2)) * grow;
      for (const [w, h, color] of /** @type {const} */ ([[0.17, 1, e.look.deep], [0.12, 0.8, e.look.main], [0.06, 0.5, e.look.core]])) {
        ctx.globalAlpha = fade * 0.75;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo((k * 0.5 - w) * cell, 0.45 * cell);
        ctx.quadraticCurveTo((k * 0.6 - w) * cell, (0.45 - tall * h * 0.5) * cell, (k * 0.42) * cell, (0.45 - tall * h) * cell);
        ctx.quadraticCurveTo((k * 0.6 + w) * cell, (0.45 - tall * h * 0.5) * cell, (k * 0.5 + w) * cell, 0.45 * cell);
        ctx.fill();
      }
    }
    return sparks(b, 8 * count, 1.1, 0.12);
  },
  call(b) { // 狩りの号令: 輪が獲物に集まる
    const { t, fade, e } = b;
    const { radius, rings } = ART_FX.hunt;
    for (let i = 0; i < rings; i++) {
      const k = Math.max(0, Math.min(1, t * 1.35 - i * 0.16));
      if (k > 0) ring(b, radius * (1 - k * k) + 0.45, 0.13 + 0.1 * k, Math.min(1, k * 3) * (e.light ? fade : 1));
    }
  },
};

/**
 * 群れの鼓動が続いている間の、薄い光（駒の後ろに描く）。
 * @param {CanvasRenderingContext2D} ctx @param {number} x マス @param {number} y マス @param {number} cell @param {number} timeMs @param {boolean} still 動かさない
 * @param {string} color
 */
export function drawBeatAura(ctx, x, y, cell, timeMs, still, color) {
  const { alpha, radius, periodMs, swing } = ART_FX.beat.aura;
  const wave = still ? 0 : Math.sin(timeMs / periodMs * TAU) * swing;
  ctx.save();
  ctx.translate((x + 0.5) * cell, (y + 0.5) * cell);
  ctx.globalAlpha = alpha + wave;
  ctx.fillStyle = color;
  for (const k of [1, 0.75]) {
    ctx.beginPath();
    ctx.arc(0, 0, (radius + wave) * k * cell, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
