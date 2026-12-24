import { drawCritical, drawStrike, disintegrate } from "./combat-draw.js";
// 演出を canvas に描く（GD 13 章）: 斬撃・衝撃・パーティクル・光・数字・ボスのオーラ・フラッシュ。描画のみ。
import { particles, glowState, popupState } from "@kit/fx";
import { COMBAT, CRITICAL_FX, FX, FX_COLORS } from "../data/fx.js";
import { drawSkillEffect } from "./fx-skill-draw.js";
import { drawSlash } from "./fx-slash.js";
import { drawArt } from "./art-draw.js";
import { ART_FX } from "../data/art-fx.js";
import { drawWind } from "./fx-wind.js";
import { THEME } from "../data/view.js";

/** @typedef {import("./fx.js").Overlay} Overlay */

/**
 * 盤面の上に重ねる演出を描く。ctx はマップの座標（1 マス cell px）に合わせて動かしておく。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ effect: Overlay, t: number }[]} overlays
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 * @param {import("./fx-skill-draw.js").ParticleScale & { glow?: number }} [scale]
 * @returns {number} 描いた粒の数
 */
export function drawOverlays(ctx, overlays, cell, scale) {
  let total = 0;
  for (const { effect: e, t } of overlays) {
    const cx = (e.at.x + 0.5) * cell;
    const cy = (e.at.y + 0.5) * cell;
    ctx.save();
    switch (e.kind) {
      case "strike":
        ctx.translate(cx, cy);
        total += drawStrike(ctx, e, t, cell, scale);
        break;
      case "slash":
        ctx.translate(cx, cy);
        drawSlash(ctx, e, t, cell, scale?.glow);
        break;
      case "wind":
        ctx.translate(cx, cy);
        total += drawWind(ctx, e, t, cell, scale?.count);
        break;
      case "art":
        ctx.translate(Math.round(cx), Math.round(cy));
        total += drawArt(ctx, e, t, cell, scale?.count);
        break;
      case "critical":
        ctx.translate(Math.round(cx), Math.round(cy));
        total += drawCritical(ctx, e, t, cell, scale);
        break;
      case "shot":
      case "wave":
      case "burst":
      case "blood":
        total += drawSkillEffect(ctx, e, t, cell, scale);
        break;
      case "particles": {
        if (e.ghost) {
          ctx.translate(cx, cy);
          total += disintegrate(ctx, e.ghost, e.seed, !!e.light, t, cell, scale);
          break;
        }
        const count = Math.round(FX.defeat.count * (scale?.count ?? 1));
        total += count;
        ctx.fillStyle = FX_COLORS.particle;
        for (const p of particles(e.seed, count, t, FX.defeat.distance * cell * (scale?.velocity ?? 1))) {
          const size = Math.max(1, FX.defeat.sizeCells * cell * p.size);
          ctx.globalAlpha = p.alpha;
          ctx.fillRect(Math.round(cx + p.x - size / 2), Math.round(cy + p.y - size / 2), size, size);
        }
        break;
      }
      case "glow": {
        const g = glowState(t);
        ctx.globalAlpha = Math.min(1, g.alpha * 0.8 * (scale?.glow ?? 1));
        ctx.strokeStyle = e.color ?? FX_COLORS.glow;
        ctx.lineWidth = Math.max(1, cell / 10);
        ctx.beginPath();
        ctx.arc(cx, cy, cell * (0.3 + 0.5 * g.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = Math.min(1, g.alpha * 0.35 * (scale?.glow ?? 1));
        ctx.fillStyle = e.color ?? FX_COLORS.glow;
        ctx.fillRect(cx - cell * 0.15, cy - cell * (0.5 + g.radius), cell * 0.3, cell * (0.5 + g.radius));
        break;
      }
      case "popup": {
        const big = e.critical || e.rim !== undefined; // 会心と、大技の数字
        const spec = { ...CRITICAL_FX.popup, ...(e.rim ? ART_FX.popup : {}) };
        const s = popupState(t, (big ? spec.rise : FX.popup.rise) * cell);
        const pulse = big && !e.light ? Math.sin(Math.min(1, t / spec.beat) * Math.PI) : 0;
        const height = big ? spec.height + spec.bounce * pulse : -FX.popup.from;
        ctx.globalAlpha = s.alpha;
        ctx.translate(Math.round(cx + (e.shift ?? 0) * cell), Math.round(cy - cell * (height + (e.lane ?? 0)) + s.dy));
        const pop = big ? spec.scale * (1 + spec.punch * pulse) : 1 + COMBAT.pop * Math.sin(Math.min(1, t * 4) * Math.PI);
        ctx.scale(pop, pop);
        ctx.lineJoin = "round";
        ctx.font = `bold ${Math.round(FX.popup.fontCells * cell)}px ${THEME.font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = Math.max(2, cell / 12) * (big ? spec.outline : 1);
        ctx.strokeStyle = FX_COLORS.outline;
        if (e.rim) { // 大技の色で縁取る
          const width = ctx.lineWidth;
          ctx.lineWidth = width * ART_FX.popup.rim;
          ctx.strokeText(e.text, 0, 0);
          ctx.lineWidth = width * ART_FX.popup.rim * 0.7;
          ctx.strokeStyle = e.rim;
          ctx.strokeText(e.text, 0, 0);
          ctx.lineWidth = width * 0.6;
          ctx.strokeStyle = FX_COLORS.outline;
        }
        ctx.strokeText(e.text, 0, 0);
        ctx.fillStyle = e.color;
        ctx.fillText(e.text, 0, 0);
        if (e.color === FX_COLORS.damage) {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillText(e.text, 0, 0);
        }
        break;
      }
    }
    ctx.restore();
  }
  return total;
}

/**
 * 画面全体のフラッシュ（変換を戻してから描く）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} alpha
 * @param {number} width
 * @param {number} height
 */
export function drawFlash(ctx, alpha, width, height) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = FX_COLORS.flash;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
