// S ランクの金色のオーラ（GD 48 章）と、中ボス・大ボス・ぬしの赤いオーラ（GD 51 章）: 体を包む光と、足元から立ちのぼる光の粒。盤面（canvas）に描く。カードの絵は cardGlow を CSS の filter に使う。描画のみ。
import { CROWN_AURA, MIGHTY_AURA, RANK_AURA } from "../data/board-view.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { speciesById } from "../data/monsters.js";
import { auraOf, isTopRank, rankOf } from "../core/stats.js";
import { cellHash } from "./scenery.js";

/** @typedef {Readonly<{ color: string, moteColor: string, glow: Readonly<Record<"periodMs" | "minAlpha" | "maxAlpha" | "radius" | "swell" | "inner" | "y", number>>, motes: Readonly<Record<"count" | "riseMs" | "bottom" | "rise" | "size", number>> }>} AuraStyle 光と粒の色・大きさ・速さ（data/board-view.js） */
/** @typedef {{ x: number, y: number, size: number, alpha: number }} Mote x・y はマスに対する割合（左上が 0）、size は 1 辺（ドット） */

/**
 * オーラをまとう個体か（ランクが S か SS）。
 * @param {{ ivs: Readonly<import("../core/stats.js").Stats> }} m
 * @returns {boolean}
 */
export function hasAura(m) {
  return isTopRank(m.ivs);
}

/**
 * 赤いオーラをまとう個体か（中ボス・大ボス・ぬし。仲間になっても続く）。
 * @param {{ species: string, nushi?: boolean, home?: unknown }} m
 * @returns {boolean}
 */
export function isMighty(m) {
  const s = speciesById(m.species);
  return m.nushi === true || s.unique === true || s.boss === true || Boolean(m.home);
}

/**
 * いちばん派手なオーラをまとう個体か: 中ボスでランクが S（仲間になっても続く。GD 111 章）。
 * @param {{ species: string, home?: unknown, ivs: Readonly<import("../core/stats.js").Stats> }} m
 * @returns {boolean}
 */
export function isCrowned(m) {
  return hasAura(m) && (uniqueMidBoss(m.species) !== null || Boolean(m.home));
}

/**
 * ランク S の中ボスの背後の光（駒の絵と赤いオーラの前に描く）: 大きな金色の光、ゆっくり回る光の筋、広がりながら消える輪。reduced なら動かさない。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left 絵の左上（デバイスピクセル）
 * @param {number} top
 * @param {number} size 絵の 1 辺
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 * @param {boolean} reduced
 */
export function drawCrown(ctx, left, top, size, scale, timeMs, reduced) {
  const { rays, ring, glow, color } = CROWN_AURA;
  const now = reduced ? 0 : timeMs;
  drawAuraGlow(ctx, left, top, size, timeMs, reduced, CROWN_AURA);
  ctx.save();
  ctx.translate(left + size / 2, top + size * glow.y);
  const reach = size * rays.length;
  const light = ctx.createRadialGradient(0, 0, size * glow.inner, 0, 0, reach);
  light.addColorStop(0, color);
  light.addColorStop(1, "transparent");
  ctx.fillStyle = light;
  ctx.globalAlpha = rays.alpha;
  ctx.beginPath();
  for (let i = 0; i < rays.count; i++) {
    const a = ((now / rays.turnMs) + i / rays.count) * Math.PI * 2;
    const long = i % 2 === 0 ? reach : reach * 0.7; // 長い筋と短い筋を交互に
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - rays.spread / 2) * long, Math.sin(a - rays.spread / 2) * long);
    ctx.lineTo(Math.cos(a + rays.spread / 2) * long, Math.sin(a + rays.spread / 2) * long);
    ctx.closePath();
  }
  ctx.fill();
  const t = reduced ? 0.5 : (now % ring.periodMs) / ring.periodMs;
  ctx.globalAlpha = ring.alpha * (1 - t);
  ctx.strokeStyle = color;
  ctx.lineWidth = ring.width * scale;
  ctx.beginPath();
  ctx.arc(0, 0, size * (ring.from + (ring.to - ring.from) * t), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * その時刻に立ちのぼっている粒。それぞれ足元から上がりながら薄くなる。reduced なら動かさない。
 * @param {number} seed 個体ごとにずらす元になる数
 * @param {number} timeMs
 * @param {boolean} reduced 動きを減らす
 * @param {AuraStyle} [style]
 * @returns {Mote[]}
 */
export function auraMotes(seed, timeMs, reduced, style = RANK_AURA) {
  const { count, riseMs, bottom, rise, size } = style.motes;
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
 * @param {AuraStyle} [style]
 */
export function drawAuraGlow(ctx, left, top, size, timeMs, reduced, style = RANK_AURA) {
  const g = style.glow;
  const wave = reduced ? 0.5 : (Math.sin((timeMs / g.periodMs) * Math.PI * 2) + 1) / 2;
  const cx = left + size / 2;
  const cy = top + size * g.y;
  const r = size * (g.radius + g.swell * wave);
  const fill = ctx.createRadialGradient(cx, cy, size * g.inner, cx, cy, r);
  fill.addColorStop(0, style.color);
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
 * @param {Pick<AuraStyle, "moteColor">} [style]
 */
export function drawMotes(ctx, motes, left, top, size, scale, style = RANK_AURA) {
  ctx.fillStyle = style.moteColor;
  for (const m of motes) {
    ctx.globalAlpha = m.alpha;
    ctx.fillRect(Math.round(left + m.x * size), Math.round(top + m.y * size), m.size * scale, m.size * scale);
  }
  ctx.globalAlpha = 1;
}

/**
 * カードの絵に掛ける光（CSS の filter）: S ランクは金色（中ボスなら大きな金色）、中ボスとぬしは赤。SS の金色は炎（ss-aura-dom.js）に任せる。どちらでもなければ空。
 * @param {{ ivs: Readonly<import("../core/stats.js").Stats>, species: string, nushi?: boolean }} m
 * @param {number} scale 1 ドットの大きさ
 * @returns {string}
 */
export function cardGlow(m, scale) {
  return [...(isMighty(m) ? [MIGHTY_AURA] : []), ...(isCrowned(m) ? [CROWN_AURA] : hasAura(m) && !auraOf(rankOf(m.ivs)) ? [RANK_AURA] : [])].map((a) => `drop-shadow(0 0 ${scale * a.cardBlur}px ${a.color})`).join(" ");
}
