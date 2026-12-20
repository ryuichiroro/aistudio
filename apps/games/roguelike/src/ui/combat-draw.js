import { drawSparks, drawTaper, easeOut, progress } from "@kit/fx";
import { COMBAT as C, CRITICAL_FX, FX, FX_COLORS } from "../data/fx.js";
import { actorFrame } from "../data/actor-animation.js";
import { monsterAnimation } from "./actor-motion.js";
import { spriteCanvas, whitePalette } from "./sprite-cache.js";

/** @typedef {CanvasRenderingContext2D} Context */
/** @typedef {import("./fx-skill-draw.js").ParticleScale & {glow?:number}} Scale */
/** @typedef {Extract<import("./fx.js").Effect,{kind:"particles"}>} Debris */

/** 攻撃軸を基準にドットの弧を掃き、芯と残光を重ねる。
 * @param {Context} ctx @param {Extract<import("./fx.js").Effect,{kind:"strike"}>} e
 * @param {number} t @param {number} cell @param {Scale} [scale] */
export function drawStrike(ctx, e, t, cell, scale) {
  const rim = e.slash ? C.rim : FX_COLORS.impact;
  const unit = cell / 16;
  const u = easeOut(t), fade = 1 - t * t;
  const cos = Math.cos(e.angle), sin = Math.sin(e.angle);
  /** @param {number} x @param {number} y @param {number} width */
  function dot(x, y, width) {
    if (e.flip) y = -y;
    const w = Math.max(1, Math.round(width * unit));
    ctx.fillRect(Math.round((x * cos - y * sin) * unit - w / 2), Math.round((x * sin + y * cos) * unit - w / 2), w, w);
  }
  ctx.globalCompositeOperation = "lighter";
  const glow = scale?.glow ?? 1;
  if (e.slash) {
    const tip = Math.min(1, t * 3.6 + 0.25);
    for (let layer = e.light ? 1 : 2; layer >= 0; layer--) {
      ctx.fillStyle = layer ? rim : C.white;
      ctx.globalAlpha = Math.min(1, fade * (layer === 2 ? 0.32 * glow : layer ? 0.72 : 1));
      for (let i = Math.floor(24 * t * t); i <= 24 * tip; i++) {
        const a = i / 24;
        const width = Math.sin(a * Math.PI);
        dot((a - 0.5) * 13 + width * 4 - 3 + u * 3 - layer * layer * 0.65, (a - 0.5) * 19, (1.4 + layer) * width);
      }
    }
  }
  if (!e.slash) {
    ctx.fillStyle = rim;
    ctx.globalAlpha = fade * 0.86;
    const r = 2 + u * 9;
    const steps = e.light ? 16 : 44;
    for (let i = 0; i < steps; i++) {
      const a = i * Math.PI * 2 / steps;
      dot(r * Math.cos(a) * 0.78, r * Math.sin(a), 1.7 - t);
    }
  }
  ctx.globalAlpha = Math.min(1, (1 - u) * glow);
  ctx.fillStyle = C.white;
  for (let i = -5; i <= 5; i++) {
    dot(i, 0, 3 - Math.abs(i) * 0.5);
    dot(0, i * 0.8, 2 - Math.abs(i) * 0.3);
  }
  const count = Math.round(C.sparks * (e.light ? C.lightRatio : 1) * (scale?.count ?? 1));
  for (let i = 0; i < count; i++) {
    const a = Math.sin(i * 2.4) * 1.5;
    const r = (6 + i * 7 % 9) * u * (scale?.velocity ?? 1);
    ctx.fillStyle = i % 3 ? rim : C.white;
    ctx.globalAlpha = fade;
    dot(r * Math.cos(a), r * Math.sin(a) + t * t * 3, 1.6 - t);
    if (!e.light) {
      ctx.globalAlpha *= 0.45;
      dot(r * Math.cos(a) * 0.8, r * Math.sin(a) * 0.8 + t * t * 3, 1);
    }
  }
  return count;
}

/** 会心の帯と縦・斜めの筋を重ね、命中点に芯と火花を描く。
 * @param {Context} ctx @param {Extract<import("./fx.js").Effect,{kind:"critical"}>} effect
 * @param {number} t @param {number} cell @param {Scale} [scale] @returns {number} 火花の数
 */
export function drawCritical(ctx, { angle, seed, light }, t, cell, scale) {
  const { band, core, rays, sparks, growth, reduced, duration } = CRITICAL_FX;
  const unit = cell / 16 * (light ? reduced.size : 1);
  const alpha = light ? reduced.alpha : 1;
  const glow = scale?.glow ?? 1;
  const extent = growth.headStart + (1 - growth.headStart) * easeOut(Math.min(1, t * growth.speed));

  const start = -band.back + band.reach * t;
  const end = band.reach * extent;
  const thickness = 1 - t;
  ctx.globalAlpha = alpha * (1 - t) ** band.decay;
  ctx.fillStyle = band.color;
  drawTaper(ctx, { angle, start, end, unit, peak: band.peak, width: band.width * thickness });
  ctx.fillStyle = band.edge;
  drawTaper(ctx, { angle, start, end, unit, peak: band.peak, width: band.edgeWidth * thickness });

  ctx.globalAlpha = alpha * (1 - t) ** rays.decay;
  for (const [i, direction] of rays.angles.entries()) {
    const ray = { angle: direction, start: 0, end: rays.lengths[i] * extent, unit };
    ctx.fillStyle = rays.color;
    drawTaper(ctx, { ...ray, width: rays.width * thickness });
    ctx.fillStyle = rays.edge;
    drawTaper(ctx, { ...ray, width: rays.edgeWidth * thickness });
  }

  const count = drawSparks(ctx, {
    seed, count: Math.round(sparks.count * (light ? C.lightRatio : 1) * (scale?.count ?? 1)), t,
    distance: sparks.reach * unit * (scale?.velocity ?? CRITICAL_FX.particleVelocity),
    size: sparks.size * unit, alpha: sparks.alpha * alpha, colors: sparks.colors,
  });
  const impact = 1 - progress(core.hold, core.duration - core.hold, t * duration);
  if (impact > 0) {
    ctx.globalAlpha = alpha * Math.min(1, impact * glow);
    const flare = { start: -core.flare * impact, end: core.flare * impact, width: core.width * impact, peak: 0.5, unit };
    ctx.fillStyle = core.rim;
    drawTaper(ctx, { ...flare, angle });
    drawTaper(ctx, { ...flare, angle: angle + Math.PI / 2 });
    ctx.fillStyle = core.color;
    const width = Math.max(1, Math.round(core.size * unit * impact));
    ctx.fillRect(-Math.floor(width / 2), -Math.floor(width / 2), width, width);
  }
  return count;
}

/** @type {WeakMap<readonly string[], {x:number,y:number,key:string}[]>} */
const pixels = new WeakMap();

/** 元のドットを順に間引いて飛ばす。絵の走査は初回だけ。
 * @param {Context} ctx @param {NonNullable<Debris["ghost"]>} ghost @param {number} seed
 * @param {boolean} light @param {number} t @param {number} cell @param {Scale} [scale] */
export function disintegrate(ctx, ghost, seed, light, t, cell, scale) {
  const { clips, palette } = monsterAnimation(ghost);
  const rows = clips.idle.frames[0].rows;
  let dots = pixels.get(rows);
  if (!dots) {
    dots = [];
    for (const [y, row] of rows.entries()) for (let x = 0; x < row.length; x++) {
      if (palette[row[x]]) dots.push({ x, y, key: row[x] });
    }
    pixels.set(rows, dots);
  }
  const size = cell * (ghost.size ?? 1);
  if (t < C.echo) {
    const q = t / C.echo;
    const echo = actorFrame(clips.fallen, t * FX.defeat.duration).rows;
    ctx.globalAlpha = 1 - q;
    ctx.drawImage(spriteCanvas(echo, palette, 1), -size / 2, -size / 2, size, size);
    ctx.globalAlpha = Math.min(1, (1 - q) ** 2 * (scale?.glow ?? 1));
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(spriteCanvas(echo, whitePalette(palette), 1), -size / 2, -size / 2, size, size);
  }
  ctx.globalCompositeOperation = "source-over";
  const n = Math.min(dots.length, Math.round(C.fragments * (light ? C.lightRatio : 1) * (scale?.count ?? 1)));
  const u = easeOut(t) * (scale?.velocity ?? 1);
  for (let i = 0; i < n; i++) {
    const p = dots[(Math.floor(i * dots.length / n) + Math.abs(seed)) % dots.length];
    const x = (p.x + 0.5) / rows[0].length - 0.5, y = (p.y + 0.5) / rows.length - 0.5;
    const a = i * 2.4 + seed;
    const w = Math.max(1, Math.round(cell * (1 - t * 0.8) * (i % 3 ? 0.075 : 0.12)));
    ctx.fillStyle = palette[p.key] ?? C.white;
    ctx.globalAlpha = Math.max(0, 1 - t * t * (1 + i % 4 * 0.18));
    ctx.fillRect(Math.round(size * x + cell * u * (x + Math.cos(a) * 0.42)),
      Math.round(size * y + cell * (u * (y + Math.sin(a) * 0.46 - 0.55) + t * t * 0.43)), w, w);
  }
  return n;
}
