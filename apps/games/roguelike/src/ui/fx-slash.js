// 専用技の斬撃（GD 249 章）: 攻撃の向きを横切る、両端の尖った軌跡。色と太さは data/heroes.js の slash。
import { drawTaper, easeOut } from "@kit/fx";
import { slashOf } from "../data/heroes.js";

/** @typedef {{ kind: "slash", at: import("@kit/grid").Point, angle: number, slash: import("../data/heroes.js").Slash, wide: boolean, light: boolean }} SlashEffect */

/** 斬る向き（攻撃の向きからのずれ）と、軌跡を引き終わるまでの割合 */
const TILT = Math.PI * 0.32, SWEEP = 0.35;

/**
 * 当たった攻撃の事実から作る斬撃。斬撃のない技なら null。
 * @param {Extract<import("../core/log.js").GameEvent, { kind: "attack" }>} e
 * @param {number} angle 攻撃の向き
 * @param {boolean} light 動きを減らす設定か
 * @returns {SlashEffect | null}
 */
export function slashEffect(e, angle, light) {
  const look = slashOf(e.skill);
  return look && { kind: "slash", at: e.to, angle, slash: look.slash, wide: (e.backers ?? 0) >= look.most, light };
}

/**
 * 原点（当てた相手の中心）に描く。
 * @param {CanvasRenderingContext2D} ctx @param {SlashEffect} e @param {number} t @param {number} cell @param {number} [glow] 光の濃さの倍率
 */
export function drawSlash(ctx, { angle, slash, wide, light }, t, cell, glow = 1) {
  const half = slash.length / 2;
  const sweep = light ? 1 : easeOut(Math.min(1, t / SWEEP)); // 動きを減らす設定では、伸びずにその場で消える
  const fade = 1 - t * t;
  const width = slash.width * (wide ? slash.wide : 1) * (light ? 1 : 1 - t * 0.6);
  const line = { angle: angle + TILT, start: -half * 16, end: (-half + slash.length * sweep) * 16, unit: cell / 16, peak: 0.6 };
  ctx.globalCompositeOperation = "lighter";
  if (wide) {
    ctx.globalAlpha = Math.min(1, fade * slash.glow * glow);
    ctx.fillStyle = slash.rim;
    drawTaper(ctx, { ...line, width: width * 16 * 2 });
  }
  ctx.globalAlpha = fade;
  ctx.fillStyle = slash.rim;
  drawTaper(ctx, { ...line, width: width * 16 });
  ctx.fillStyle = slash.core;
  drawTaper(ctx, { ...line, width: width * 8 });
}
