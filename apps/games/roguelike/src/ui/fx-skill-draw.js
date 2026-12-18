import { elementHit } from "./element-draw.js";
import { ELEMENT_FX, styleOf } from "../data/element-fx.js";
// スキル・飛び道具・血しぶきを canvas に描く（GD 46 章）。fx-draw.js から呼ぶ。描画のみ。
import { easeOut, particles, spray } from "@kit/fx";
import { FX_COLORS } from "../data/fx.js";
import { ELEMENTS, SKILL_FX } from "../data/skill-fx.js";
import { ITEM_SPRITES } from "../data/sprites/index.js";
import { itemById } from "../data/items.js";
import { spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("../data/skill-fx.js").Look} Look */
/** @typedef {Extract<import("./fx.js").Effect, { kind: "shot" | "wave" | "burst" | "blood" }>} SkillEffect */

/** @typedef {{ count: number, velocity: number, light?: boolean, glow?: number }} ParticleScale */

/** 絵の 1 辺のドット数 */
const SPRITE = 16;

/**
 * @param {CanvasRenderingContext2D} ctx マップの座標に合わせたもの（呼ぶ側で save / restore する）
 * @param {SkillEffect} e
 * @param {number} t
 * @param {number} cell
 * @param {ParticleScale} [scale]
 * @returns {number} 描いた粒の数
 */
export function drawSkillEffect(ctx, e, t, cell, scale) {
  const cx = (e.at.x + 0.5) * cell;
  const cy = (e.at.y + 0.5) * cell;
  if (e.kind !== "blood" && e.light) scale = { count: 1, velocity: 1, ...scale, light: true };
  switch (e.kind) {
    case "shot": return drawShot(ctx, e, t, cell, scale);
    case "wave": return drawWave(ctx, e.look, cx, cy, e.radius * cell, t, cell, scale);
    case "burst": {
      ctx.translate(cx, cy);
      const count = elementHit(ctx, e.look, e.seed, t, cell * (e.size ?? 1), scale);
      if (count !== null) return count;
      ctx.translate(-cx, -cy);
      return drawBurst(ctx, e.look, e.seed, cx, cy, t, cell * (e.size ?? 1), scale);
    }
    case "blood": {
      const b = SKILL_FX.blood;
      ctx.fillStyle = e.color;
      const n = Math.round(e.count * (scale?.count ?? 1));
      const distance = b.distance * cell * (scale?.velocity ?? e.velocity ?? 1);
      for (const p of spray(e.seed, n, t, e.dx, e.dy, distance)) dot(ctx, cx + p.x, cy + p.y, b.size * cell * p.size, p.alpha);
      return n;
    }
  }
}

/** 中心が (x, y) の四角い粒 @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} size @param {number} alpha */
function dot(ctx, x, y, size, alpha) {
  const s = Math.max(1, Math.round(size));
  ctx.globalAlpha = alpha;
  ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
}

/**
 * 飛ぶもの: 投げたアイテムはその絵が回りながら、貫く矢とスキルは属性の色の針か玉が尾を引いて飛ぶ。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Extract<SkillEffect, { kind: "shot" }>} e
 * @param {number} t
 * @param {number} cell
 * @param {ParticleScale} [scale]
 */
function drawShot(ctx, e, t, cell, scale) {
  const dx = (e.to.x - e.at.x) * cell;
  const dy = (e.to.y - e.at.y) * cell;
  const cx = (e.at.x + 0.5) * cell;
  const cy = (e.at.y + 0.5) * cell;
  ctx.translate(cx + dx * t, cy + dy * t);
  if (e.item && itemById(e.item).effect !== "pierce") {
    const sprite = ITEM_SPRITES[e.item];
    const image = spriteCanvas(sprite.rows, sprite.palette, Math.max(1, Math.round(cell / SPRITE)));
    ctx.rotate(t * Math.PI * 4);
    ctx.drawImage(image, -cell * 0.35, -cell * 0.35, cell * 0.7, cell * 0.7);
    return 0;
  }
  const look = e.look ?? ELEMENTS.blade;
  const size = SKILL_FX.shot.size * cell;
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = look.colors[1];
  const room = Math.hypot(dx, dy) * t; // 尾は出た所より後ろへ伸ばさない
  const kind = styleOf(look);
  const tail = scale?.light ? 2 : SKILL_FX.shot.trail;
  let drawn = 0;
  for (let i = 1; i <= tail; i++) {
    const back = i * size * 1.1;
    if (back >= room) break;
    const sway = Math.sin(t * 16 - i * 1.4) * size;
    const y = kind === "thunder" ? (i % 2 ? -1 : 1) * size * 0.6 :
      kind === "fire" || kind === "wind" || kind === "water" ? sway * 0.64 : 0;
    ctx.fillStyle = look.colors[i % 2];
    dot(ctx, -back, y, size * (1 - i / (tail + 1)), 0.9 - i * 0.12);
    drawn++;
    if (!scale?.light && (kind === "ice" || kind === "dark" || kind === "wind")) {
      dot(ctx, -back, -sway, size * 0.45, 0.6 - i * 0.09);
      drawn++;
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = look.colors[0];
  if (look.shot === "needle") {
    ctx.beginPath();
    ctx.moveTo(size * 2, 0);
    ctx.lineTo(-size, -size * 0.6);
    ctx.lineTo(-size, size * 0.6);
    ctx.fill();
  } else {
    dot(ctx, 0, 0, size * 1.9, 1);
    ctx.fillStyle = look.colors[1];
    dot(ctx, 0, 0, size * 0.8, 1);
  }
  return drawn;
}

/**
 * 周りに広がる波: 2 重の輪と、渦を巻いて外へ出る粒。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Look} look
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius px
 * @param {number} t
 * @param {number} cell
 * @param {ParticleScale} [scale]
 */
function drawWave(ctx, look, cx, cy, radius, t, cell, scale) {
  const r = radius * easeOut(t);
  look.colors.forEach((color, i) => {
    ctx.globalAlpha = (1 - t) * (i ? 0.5 : 0.9);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, cell * (i ? 0.06 : 0.14) * (1 - t * 0.5));
    ctx.beginPath();
    ctx.arc(cx, cy, r * (i ? 0.72 : 1), 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = look.colors[0];
  const kind = styleOf(look);
  const n = Math.round(SKILL_FX.wave.specks * (scale?.count ?? 1) * (scale?.light ? ELEMENT_FX.lightRatio : 1));
  const spread = r * 0.86 * (scale?.velocity ?? 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + t * 2.4;
    const x = cx + Math.cos(a) * spread, y = cy + Math.sin(a) * spread;
    const size = cell * SKILL_FX.hit.size;
    ctx.fillStyle = look.colors[i % 2];
    dot(ctx, x, y, size, 1 - t);
    if (scale?.light) continue;
    if (kind === "fire") dot(ctx, x, y - cell * t * 0.6, size * 0.7, 1 - t);
    if (kind === "ice" || kind === "thunder") dot(ctx, x + Math.cos(a) * size, y + Math.sin(a) * size, size * 0.8, 1 - t);
  }
  if (!scale?.light && (kind === "fire" || kind === "ice" || kind === "thunder")) return n * 2;
  return n;
}

/**
 * 属性の当たり（Look.hit の形）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Look} look
 * @param {number} seed
 * @param {number} cx
 * @param {number} cy
 * @param {number} t
 * @param {number} cell
 * @param {ParticleScale} [scale]
 */
function drawBurst(ctx, look, seed, cx, cy, t, cell, scale) {
  const { count, distance, size } = SKILL_FX.hit;
  const color = (/** @type {number} */ i) => look.colors[i % 2];
  if (look.hit === "slash") {
    ctx.lineCap = "round";
    const reach = easeOut(Math.min(1, t * 2));
    for (let i = -1; i <= 1; i++) { // 平行に走る 3 本の斬撃
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = color(i + 1);
      ctx.lineWidth = Math.max(1, cell * (i ? 0.06 : 0.12));
      const ox = i * cell * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + ox + cell * 0.45, cy - cell * 0.45);
      ctx.lineTo(cx + ox + cell * (0.45 - 0.9 * reach), cy + cell * (-0.45 + 0.9 * reach));
      ctx.stroke();
    }
    return 0;
  }
  const specks = particles(seed, Math.round(count * (scale?.count ?? 1)), t, distance * cell * (scale?.velocity ?? 1));
  if (look.hit === "smash") { // 割れ目が走り、破片が落ちる
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = look.colors[0];
    ctx.lineWidth = Math.max(1, cell * 0.09);
    for (const p of particles(seed, 6, Math.min(0.99, t * 2), cell * 0.6)) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + p.x * 0.5 - p.y * 0.2, cy + p.y * 0.5 + p.x * 0.2);
      ctx.lineTo(cx + p.x, cy + p.y);
      ctx.stroke();
    }
  }
  specks.forEach((p, i) => {
    ctx.fillStyle = color(i);
    if (look.hit === "rise") dot(ctx, cx + p.x * 0.7, cy + p.y * 0.4 + cell * (0.25 - 0.8 * t), cell * size * 1.3 * p.size, p.alpha); // 立ちのぼる
    else if (look.hit === "smash") dot(ctx, cx + p.x, cy + p.y + cell * 0.5 * t * t, cell * size * 1.2, p.alpha);
    else { // 外を向いた欠片
      const a = Math.atan2(p.y, p.x);
      const s = cell * size * 1.6 * p.size;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.moveTo(cx + p.x + Math.cos(a) * s, cy + p.y + Math.sin(a) * s);
      ctx.lineTo(cx + p.x + Math.cos(a + 2.4) * s * 0.5, cy + p.y + Math.sin(a + 2.4) * s * 0.5);
      ctx.lineTo(cx + p.x + Math.cos(a - 2.4) * s * 0.5, cy + p.y + Math.sin(a - 2.4) * s * 0.5);
      ctx.fill();
    }
  });
  if (look.hit !== "smash") return specks.length;
  ctx.globalAlpha = (1 - t) * 0.6;
  ctx.fillStyle = FX_COLORS.flash;
  dot(ctx, cx, cy, cell * 0.3 * (1 - t), (1 - t) * 0.6);
  return specks.length;
}
