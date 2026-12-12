// 演出を canvas に描く（GD 13 章）: 斬撃・衝撃・パーティクル・光・数字・ボスのオーラ・フラッシュ。描画のみ。
import { easeOut, particles, glowState, popupState } from "@kit/fx";
import { FX, FX_COLORS } from "../data/fx.js";
import { drawSkillEffect } from "./fx-skill-draw.js";
import { THEME } from "../data/view.js";

/** @typedef {import("./fx.js").Overlay} Overlay */

/**
 * 盤面の上に重ねる演出を描く。ctx はマップの座標（1 マス cell px）に合わせて動かしておく。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ effect: Overlay, t: number }[]} overlays
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 */
export function drawOverlays(ctx, overlays, cell) {
  for (const { effect: e, t } of overlays) {
    const cx = (e.at.x + 0.5) * cell;
    const cy = (e.at.y + 0.5) * cell;
    ctx.save();
    switch (e.kind) {
      case "strike":
        if (e.slash) drawSlash(ctx, cx, cy, cell, t);
        else drawImpact(ctx, cx, cy, cell, t);
        break;
      case "shot":
      case "wave":
      case "burst":
      case "blood":
        drawSkillEffect(ctx, e, t, cell);
        break;
      case "particles":
        ctx.fillStyle = FX_COLORS.particle;
        for (const p of particles(e.seed, FX.defeat.count, t, FX.defeat.distance * cell)) {
          const size = Math.max(1, FX.defeat.sizeCells * cell * p.size);
          ctx.globalAlpha = p.alpha;
          ctx.fillRect(Math.round(cx + p.x - size / 2), Math.round(cy + p.y - size / 2), size, size);
        }
        break;
      case "glow": {
        const g = glowState(t);
        ctx.globalAlpha = g.alpha * 0.8;
        ctx.strokeStyle = e.color ?? FX_COLORS.glow;
        ctx.lineWidth = Math.max(1, cell / 10);
        ctx.beginPath();
        ctx.arc(cx, cy, cell * (0.3 + 0.5 * g.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = g.alpha * 0.35;
        ctx.fillStyle = e.color ?? FX_COLORS.glow;
        ctx.fillRect(cx - cell * 0.15, cy - cell * (0.5 + g.radius), cell * 0.3, cell * (0.5 + g.radius));
        break;
      }
      case "popup": {
        const s = popupState(t, FX.popup.rise * cell);
        ctx.globalAlpha = s.alpha;
        ctx.font = `bold ${Math.round(FX.popup.fontCells * cell)}px ${THEME.font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = Math.max(2, cell / 12);
        ctx.strokeStyle = FX_COLORS.outline;
        ctx.strokeText(e.text, cx, cy - cell * 0.3 + s.dy);
        ctx.fillStyle = e.color;
        ctx.fillText(e.text, cx, cy - cell * 0.3 + s.dy);
        break;
      }
    }
    ctx.restore();
  }
}

/**
 * 斬撃: 斜めに走る 2 本の線。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} cell
 * @param {number} t
 */
function drawSlash(ctx, cx, cy, cell, t) {
  const reach = easeOut(Math.min(1, t * 2));
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = FX_COLORS.slash;
  ctx.lineCap = "round";
  for (const [offset, width] of [[-0.12, 0.09], [0.12, 0.05]]) {
    ctx.lineWidth = Math.max(1, cell * width);
    ctx.beginPath();
    ctx.moveTo(cx - cell * 0.4 + offset * cell, cy - cell * 0.4);
    ctx.lineTo(cx + (-0.4 + 0.8 * reach) * cell + offset * cell, cy + (-0.4 + 0.8 * reach) * cell);
    ctx.stroke();
  }
}

/**
 * 衝撃: 広がる輪と放射の線。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} cell
 * @param {number} t
 */
function drawImpact(ctx, cx, cy, cell, t) {
  const r = cell * (0.15 + 0.35 * easeOut(t));
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = FX_COLORS.impact;
  ctx.lineWidth = Math.max(1, cell / 12);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1);
    ctx.lineTo(cx + Math.cos(a) * r * 1.5, cy + Math.sin(a) * r * 1.5);
    ctx.stroke();
  }
}

/**
 * ボスのオーラ: 足元で明滅する楕円。
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }} at マス
 * @param {number} cell
 * @param {number} timeMs
 * @param {string} [color] 既定はボスの色（ぬしは FX_COLORS.nushi）
 */
export function drawAura(ctx, at, cell, timeMs, color = FX_COLORS.aura) {
  const wave = (Math.sin((timeMs / FX.aura.periodMs) * Math.PI * 2) + 1) / 2;
  ctx.save();
  ctx.globalAlpha = FX.aura.minAlpha + (FX.aura.maxAlpha - FX.aura.minAlpha) * wave;
  ctx.fillStyle = color;
  ctx.beginPath();
  const r = FX.aura.radius * cell * (0.9 + 0.1 * wave);
  ctx.ellipse((at.x + 0.5) * cell, (at.y + 0.7) * cell, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
