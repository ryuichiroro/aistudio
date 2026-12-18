import { particles } from "./curves.js";
import { createTimeline } from "./timeline.js";

/**
 * 命中時に一度だけずれて戻る揺れ。amplitude と戻り値の単位は同じ。
 * @param {number} t 経過の割合（0〜1）
 * @param {number} amplitude @param {number} angle ずらす方向（ラジアン）
 */
export function impactOffset(t, amplitude, angle) {
  const distance = Math.sin(Math.PI * t) * (1 - t) * amplitude;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
}

/** 描画時刻を短時間だけ固定する。時刻と長さは同じ単位で渡す。 */
export function createHitStop() {
  /** @type {ReturnType<typeof createTimeline<number>>} */
  const windows = createTimeline();
  return {
    /** @param {number} start 命中時刻 @param {number} duration 固定する時間 */
    add(start, duration) { windows.add(start, duration, start); },
    /** @param {number} now 現在時刻 @returns {number} 盤面を描く時刻 */
    time(now) {
      return windows.active(now).reduce((time, { data: start }) => Math.min(time, start), now);
    },
    clear: windows.clear,
  };
}

/**
 * 先端の尖ったドットの光を、原点から angle の方向へ描く。長さと太さは unit の倍数。
 * 色と透明度は呼び出し側が設定する。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{angle:number, start:number, end:number, width:number, unit:number, peak?:number}} spec
 */
export function drawTaper(ctx, { angle, start, end, width, unit, peak = 0 }) {
  const length = end - start;
  if (length <= 0 || width <= 0) return;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const steps = Math.ceil(length);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const taper = t < peak ? t / peak : (1 - t) / (1 - peak);
    const size = Math.max(1, Math.round(Math.max(1, width * taper) * unit));
    const d = (start + t * length) * unit;
    ctx.rect(Math.round(d * cos - size / 2), Math.round(d * sin - size / 2), size, size);
  }
  ctx.fill();
}

/** 原点から飛び散る四角い火花を描く。距離と大きさはピクセル。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{seed:number, count:number, t:number, distance:number, size:number, alpha:number, colors:readonly [string, ...string[]]}} spec
 * @returns {number} 描いた粒の数
 */
export function drawSparks(ctx, { seed, count, t, distance, size, alpha, colors }) {
  const dots = particles(seed, count, t, distance);
  for (const [i, dot] of dots.entries()) {
    const width = Math.max(1, Math.round(dot.size * size));
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = dot.alpha * alpha;
    ctx.fillRect(Math.round(dot.x - width / 2), Math.round(dot.y - width / 2), width, width);
  }
  return dots.length;
}
