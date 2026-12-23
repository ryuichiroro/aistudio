// 地図の印の形と、全体マップの下の凡例（GD 214 章）。印は色だけでなく形でも見分ける。描画のみ。
import { MAP_LEGEND } from "../data/first-steps.js";
import { MAP_VIEW, THEME } from "../data/view.js";

/** @typedef {"square" | "diamond" | "down" | "plus" | "circle"} Shape */

/** 上から t（0〜1）の所の幅（1 が全幅） @type {Readonly<Record<Shape, (t: number) => number>>} */
const WIDTHS = Object.freeze({
  square: () => 1,
  diamond: (t) => 1 - Math.abs(2 * t - 1),
  down: (t) => 1 - t,
  circle: (t) => Math.sqrt(1 - (2 * t - 1) ** 2),
  plus: (t) => (t > 1 / 3 && t < 2 / 3 ? 1 : 1 / 3),
});

/**
 * 印の形の、行ごとの左端と幅（px）。同じ幅が続く行はまとめる。
 * @param {Shape} shape @param {number} size 一辺（px、1 以上の整数）
 * @returns {{ left: number, top: number, width: number, height: number }[]}
 */
export function markRows(shape, size) {
  /** @type {{ left: number, top: number, width: number, height: number }[]} */
  const rows = [];
  for (let y = 0; y < size; y++) {
    const half = Math.round((size * (1 - WIDTHS[shape]((y + 0.5) / size))) / 2);
    const left = Math.min(half, Math.floor((size - 1) / 2));
    const width = size - left * 2;
    const last = rows[rows.length - 1];
    if (last && last.left === left) last.height += 1;
    else rows.push({ left, top: y, width, height: 1 });
  }
  return rows;
}

/**
 * (cx, cy) を中心に、一辺 size（px）の印を塗る。
 * @param {CanvasRenderingContext2D} ctx @param {Shape} shape @param {string} color @param {number} cx @param {number} cy @param {number} size
 */
export function drawMark(ctx, shape, color, cx, cy, size) {
  const s = Math.max(1, Math.round(size));
  ctx.fillStyle = color;
  const [left, top] = [Math.round(cx - s / 2), Math.round(cy - s / 2)];
  for (const r of markRows(shape, s)) ctx.fillRect(left + r.left, top + r.top, r.width, r.height);
}

/** 凡例に載せる印 @typedef {"midboss" | "stairs" | "way" | "waypoint" | "waypointDark" | "self"} MapSign */

/**
 * 凡例に載せる印を描く（地図と、遊び方の説明で共通）。自分は二重の丸（GD 217 章）。
 * @param {CanvasRenderingContext2D} ctx @param {MapSign} sign @param {number} cx 中心 @param {number} cy @param {number} cellPx 地図の 1 マス（大物は、その大きさを掛けた値）
 */
export function drawMapSign(ctx, sign, cx, cy, cellPx) {
  const { colors, markSize } = MAP_VIEW;
  const mark = (/** @type {Shape} */ shape, /** @type {string} */ color, /** @type {number} */ size) => drawMark(ctx, shape, color, cx, cy, cellPx * size);
  switch (sign) {
    case "midboss": mark("diamond", colors.guardian, markSize.big); return;
    case "stairs": mark("down", colors.stairs, markSize.sign); return;
    case "way": mark("plus", colors.entrance, markSize.sign); return; // まだ先がある所（GD 217 章）
    case "waypoint": mark("square", colors.waypoint, markSize.waypoint); return;
    case "waypointDark": mark("square", colors.waypointDark, markSize.waypoint); return;
    case "self": {
      const { rim, ring, hole, dot } = markSize.self;
      mark("circle", colors.outline, rim);
      mark("circle", colors.player, ring);
      mark("circle", colors.outline, hole);
      mark("circle", colors.player, dot);
    }
  }
}

/** @returns {HTMLElement} 全体マップの凡例と、道しるべ・加護の説明 */
export function createMapLegend() {
  const element = document.createElement("div");
  element.dataset.map = "legend";
  Object.assign(element.style, { flex: "none", maxWidth: "95%", fontSize: "0.85em", lineHeight: "1.3", textAlign: "center", color: THEME.text });
  element.append(...[MAP_LEGEND.marks, MAP_LEGEND.waypoint].map((text) => {
    const line = document.createElement("div");
    line.textContent = text;
    return line;
  }));
  return element;
}
