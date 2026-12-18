import { easeOut } from "@kit/fx";
import { ELEMENT_FX as F, styleOf } from "../data/element-fx.js";

/** @typedef {import("../data/skill-fx.js").Look} Look */
/** @typedef {import("./fx-skill-draw.js").ParticleScale} Scale */
/** @typedef {CanvasRenderingContext2D} Context */
const TAU = Math.PI * 2;

/** 中心を原点に、1 マスを共通のドット格子で描く。 @param {Context} ctx @param {number} cell */
function brush(ctx, cell) {
  const step = cell / F.grid;
  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color @param {number} alpha */
  function rect(x, y, w, h, color, alpha) {
    if (alpha <= 0 || w <= 0 || h <= 0) return;
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillRect(Math.round((x - w / 2) * step), Math.round((y - h / 2) * step),
      Math.max(1, Math.round(w * step)), Math.max(1, Math.round(h * step)));
  }
  /** @param {number} x @param {number} y @param {number} r @param {string} color @param {number} alpha */
  function star(x, y, r, color, alpha) {
    rect(x, y, r, 1.5, color, alpha);
    rect(x, y, 1.5, r, color, alpha);
  }
  /** @param {number} x @param {number} y @param {number} dx @param {number} dy @param {number} w @param {string} color @param {number} alpha */
  function line(x, y, dx, dy, w, color, alpha) {
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1;
    for (let i = 0; i <= steps; i++) rect(x + dx * i / steps, y + dy * i / steps, w, w, color, alpha);
  }
  return { rect, star, line };
}

/** 属性ごとの着弾。呼び出し側で座標変換を復元する。未登録の見た目は従来の当たりに渡す。
 * @param {Context} ctx @param {Look} look @param {number} seed @param {number} t
 * @param {number} cell @param {Scale} [scale] @returns {number|null} */
export function elementHit(ctx, look, seed, t, cell, scale) {
  const kind = styleOf(look);
  if (!kind || kind === "blade") return null;
  const [main, edge] = look.colors;
  const { rect, star, line } = brush(ctx, cell);
  const light = !!scale?.light;
  const n = Math.round(F.count[kind] * (scale?.count ?? 1) * (light ? F.lightRatio : 1));
  const u = easeOut(t), fade = 1 - t * t, flash = (1 - u) ** 2;
  const speed = scale?.velocity ?? 1;
  const glow = F.glow * (scale?.glow ?? 1) * (light ? F.lightRatio : 1);
  const spin = seed % 17;
  /** @param {number} r @param {number} y @param {number} flat @param {string} color @param {number} alpha */
  function ring(r, y, flat, color, alpha) {
    const steps = light ? 16 : 40;
    for (let i = 0; i < steps; i++) {
      const a = i * TAU / steps;
      rect(Math.cos(a) * r, y + Math.sin(a) * r * flat, 1.6, 1.4, color, alpha);
    }
  }
  if (kind !== "dark" && kind !== "earth") {
    ctx.globalCompositeOperation = "lighter";
    rect(0, 0, 13, 9, main, glow * flash);
    rect(0, 0, 9, 13, main, glow * flash);
    ctx.globalCompositeOperation = "source-over";
  }
  switch (kind) {
    case "fire":
      ring(2 + 14 * u, 1, 0.78, main, flash);
      for (let i = -2; i <= 2; i++) {
        const x = i * 3 + Math.sin(spin + i + t * 8) * u * 2;
        const h = (18 - Math.abs(i) * 4) * (0.35 + Math.sin(t * Math.PI) * 0.85) * fade;
        rect(x, 5 - h / 2 - t * 8, 4, h, F.ember, fade * 0.75);
        rect(x, 5 - h * 0.38 - t * 8, 3, h * 0.78, main, fade);
        rect(x, 5 - h * 0.22 - t * 8, 2, h * 0.45, edge, fade);
      }
      star(0, 0, 17 * flash, F.core, flash);
      break;
    case "ice": {
      const freeze = Math.min(1, 0.25 + t * 4), shatter = Math.max(0, (t - 0.32) / 0.68);
      for (let i = -2; i <= 2; i++) {
        const h = freeze * (21 - Math.abs(i) * 4);
        for (let k = 0; k < 8; k++) {
          const w = Math.min(4, 8 - k);
          const x = i * (3 + k * 0.4 + shatter * 6);
          const y = 7 - h * k / 8 + shatter * shatter * 10;
          rect(x, y, w, h / 8 + 0.5, main, (1 - shatter) ** 3 * 0.82);
          rect(x - w / 3, y, 1, h / 8 + 0.5, edge, (1 - shatter) ** 3);
        }
      }
      star(0, -4, 14, F.core, Math.max(0, 1 - Math.abs(t - 0.32) * 7));
      break;
    }
    case "thunder": {
      const phase = light ? 0 : Math.floor(t * 5);
      let x = Math.sin(phase + spin) * 5;
      for (let i = 0; i < 7; i++) {
        const y = i * 4 - 28;
        const next = i === 6 ? 0 : Math.sin(i * 4 + spin + phase * 7) * 5;
        if (!light) line(x, y, next - x, 4, 4, edge, glow * (1 - t));
        line(x, y, next - x, 4, 2.5, main, fade);
        line(x, y, next - x, 4, 1, F.core, fade);
        if (i === 3 || i === 5) {
          const dx = i === 3 ? -7 : 7;
          line(x, y, dx, 3, 1.5, edge, fade);
          line(x + dx, y + 3, -dx / 3, 6, 1, main, fade);
        }
        x = next;
      }
      star(0, 0, 18 * (1 - t), main, fade);
      break;
    }
    case "water":
      ring(14 * u, 6, 0.32, main, fade);
      ring(10 * u, 5, 0.3, edge, 1 - t);
      for (let i = -1; i <= 1; i += 2) {
        for (let j = 0; j < 10; j++) {
          const x = i * (2 + j * u);
          const y = 5 - Math.sin(j / 6) * (1 - t) * 12;
          rect(x, y, 2, 4, main, fade * 0.74);
          rect(x, y - 2, 2, 1, edge, fade);
        }
      }
      break;
    case "wind":
      for (let i = 0; i < 3; i++) {
        const m = light ? 10 : 22;
        for (let j = 0; j < m; j++) {
          const a = spin + t * 7 + i * TAU / 3 + j / m * 1.8;
          const r = (5 + 11 * u) * (0.55 + j / m * 0.45);
          rect(Math.cos(a) * r, Math.sin(a) * r * 0.68 - t * 5, 2, 2, j > m * 0.78 ? edge : main, fade * j / m);
        }
      }
      break;
    case "earth":
      for (let i = -2; i <= 2; i++) {
        const h = (13 - Math.abs(i) * 3) * Math.min(1, t * 7 + 0.2) * fade;
        const x = i * (4 + u * 1.5);
        rect(x, 8 - h / 2, 4.5, h, main, fade);
        rect(x, 8 - h, 4.5, 2, edge, fade);
        rect(x - 1, 9 - h, 2, 1, F.core, fade * 0.75);
        line(x, 8, i * 2, 4 * u, 1.3, F.shadow, fade);
      }
      break;
    case "spore":
      for (let i = 0; i < 5; i++) {
        const x = Math.cos(i * 2.4 + spin) * 9 * u;
        const y = Math.sin(i * 2.4 + spin) * 6 * u - t * 10;
        rect(x, y, 9, 6, edge, 0.22 * fade);
        rect(x, y, 6, 9, main, 0.18 * fade);
        rect(x, y, 3, 3, edge, fade);
      }
      break;
    case "leaf":
      for (let i = -1; i <= 1; i++) {
        for (let j = 0; j < 12; j++) {
          const x = i * j * 0.8 + Math.sin(j * 0.6 + t * 3) * 2;
          rect(x, 7 - j * u * 1.65, 1.5, 2, j % 4 ? main : edge, fade);
          if (j % 4 === 3) rect(x + (j === 7 ? -2 : 2), 6 - j * u * 1.65, 4, 2, main, fade);
        }
      }
      break;
    case "light":
      ctx.globalCompositeOperation = "lighter";
      for (let i = -1; i <= 1; i++) rect(i * 5, -8, 3, 34, main, glow * fade);
      star(0, 0, 29 * (1 - t), main, fade);
      rect(0, 0, 3, 20 * (1 - t), edge, fade);
      ring(14 * u, 0, 1, main, 1 - t);
      break;
    case "dark":
      for (let i = 7; i > 0; i--) {
        const w = (16 - i) * fade;
        rect(0, 0, w, i * 2 * fade, F.shadow, 0.32 * fade);
      }
      ring(15 - 12 * u, 0, 1, main, fade);
      rect(0, 0, 2, 17 * t, main, fade);
      break;
    case "sound":
      for (let i = 0; i < 3; i++) ring(Math.max(0, 16 * u - i * 4), 0, 1, main, fade / (i + 1));
      break;
    case "heal":
      ring(10 * u, 7 - t * 7, 0.35, main, fade);
      rect(0, -u * 7, 10, 3, main, fade);
      rect(0, -u * 7, 3, 10, main, fade);
      star(0, -u * 7, 7, edge, fade);
      break;
    case "boost":
    case "weaken": {
      const sign = kind === "boost" ? -1 : 1;
      for (let j = 0; j < 2; j++) for (let i = -1; i <= 1; i += 2) {
        const y = sign * (u * 14 - j * 6 - 2);
        line(0, y, i * 6, -sign * 4, 2.6, main, fade);
        line(0, y - sign * 2, i * 6, -sign * 4, 1, edge, fade);
      }
      break;
    }
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + spin + (kind === "dark" ? u * 3 : 0);
    const fly = kind === "ice" ? Math.max(0, (t - 0.28) / 0.72) : u;
    const r = (8 + i * 7 % 11) * (kind === "dark" ? 1 - u : fly) * speed;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    const c = i % 3 ? main : edge;
    if (kind === "fire" || kind === "spore" || kind === "heal" || kind === "boost" || kind === "weaken") {
      const py = y * 0.45 + (kind === "weaken" ? 1 : -1) * (t * 20 - 5);
      if (kind === "heal") star(x, py, 4, c, fade);
      else rect(x, py, 1.5, 2.6, c, fade);
    } else if (kind === "light" || kind === "thunder") star(x, y, 5 * fade, c, fade);
    else if (kind === "ice" && fly === 0) continue;
    else if (kind === "ice") line(x, y + t * t * 6, Math.cos(a) * 4, Math.sin(a) * 4, 1.8, c, fade);
    else if (kind === "water" || kind === "earth") rect(x, y * 0.6 - 12 * t + 17 * t * t, 2, 3, c, fade);
    else rect(x, y, kind === "leaf" ? 4 : 2, 2, c, fade);
  }
  return n;
}
