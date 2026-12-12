// S ランクのオーラ（GD 48 章）: 体を包む光と、足元から立ちのぼる光の粒。盤面（canvas）に描く。カードの絵は rankGlow を CSS の filter に使う。描画のみ。
import { RANK_AURA } from "../data/board-view.js";
import { rankOf } from "../core/stats.js";
import { cellHash } from "./scenery.js";

/** @typedef {{ x: number, y: number, size: number, alpha: number }} Mote x・y はマスに対する割合（左上が 0）、size は 1 辺（ドット） */

/**
 * オーラをまとう個体か（ランクが S）。
 * @param {{ ivs: Readonly<import("../core/stats.js").Stats> }} m
 * @returns {boolean}
 */
export function hasAura(m) {
  return rankOf(m.ivs) === RANK_AURA.rank;
}

/**
 * その時刻に立ちのぼっている粒。それぞれ足元から上がりながら薄くなる。reduced なら動かさない。
 * @param {number} seed 個体ごとにずらす元になる数
 * @param {number} timeMs
 * @param {boolean} reduced 動きを減らす
 * @returns {Mote[]}
 */
export function auraMotes(seed, timeMs, reduced) {
  const { count, riseMs, bottom, rise, size } = RANK_AURA.motes;
  return Array.from({ length: count }, (_, i) => {
    const clock = (reduced ? 0 : timeMs) + (i * riseMs) / count;
    const t = (clock % riseMs) / riseMs;
    const x = (cellHash(seed + i, reduced ? 0 : Math.floor(clock / riseMs), 11) % 1000) / 1000;
    return { x, y: bottom - rise * t, size: t < 0.5 ? size : Math.max(1, size - 1), alpha: 1 - t };
  });
}

/**
 * 体を包む光（駒の絵の前に描く）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left 絵の左上（デバイスピクセル）
 * @param {number} top
 * @param {number} size 絵の 1 辺
 * @param {number} timeMs
 * @param {boolean} reduced
 */
export function drawAuraGlow(ctx, left, top, size, timeMs, reduced) {
  const g = RANK_AURA.glow;
  const wave = reduced ? 0.5 : (Math.sin((timeMs / g.periodMs) * Math.PI * 2) + 1) / 2;
  const cx = left + size / 2;
  const cy = top + size * g.y;
  const r = size * (g.radius + g.swell * wave);
  const fill = ctx.createRadialGradient(cx, cy, size * g.inner, cx, cy, r);
  fill.addColorStop(0, RANK_AURA.color);
  fill.addColorStop(1, "transparent");
  ctx.save();
  ctx.globalAlpha = g.minAlpha + (g.maxAlpha - g.minAlpha) * wave;
  ctx.fillStyle = fill;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

/**
 * 立ちのぼる粒（駒の絵の後に描く）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Mote[]} motes
 * @param {number} left 絵の左上（デバイスピクセル）
 * @param {number} top
 * @param {number} size 絵の 1 辺
 * @param {number} scale 1 ドットの大きさ
 */
export function drawMotes(ctx, motes, left, top, size, scale) {
  ctx.fillStyle = RANK_AURA.color;
  for (const m of motes) {
    ctx.globalAlpha = m.alpha;
    ctx.fillRect(Math.round(left + m.x * size), Math.round(top + m.y * size), m.size * scale, m.size * scale);
  }
  ctx.globalAlpha = 1;
}

/**
 * カードの絵に掛ける光（CSS の filter）。S ランクでなければ空。
 * @param {{ ivs: Readonly<import("../core/stats.js").Stats> }} m
 * @param {number} scale 1 ドットの大きさ
 * @returns {string}
 */
export function rankGlow(m, scale) {
  return hasAura(m) ? `drop-shadow(0 0 ${scale * RANK_AURA.cardBlur}px ${RANK_AURA.color})` : "";
}
