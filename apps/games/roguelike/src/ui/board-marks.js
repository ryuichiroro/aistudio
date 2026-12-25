// 盤面に重ねる印（GD 27 章）: 床のアイテムの影ときらめき、仲間の輪と申し出中のハート（GD 219）、スキルの範囲。canvas に描くだけ。
import { ALLY_RING, ITEM_MARK, OFFER_HEART, QUARRY_MARK, SKILL_PREVIEW } from "../data/board-view.js";
import { cellHash } from "./scenery.js";
import { sizeOf } from "../core/body.js";

/** @typedef {import("@kit/grid").Point} Point */

/**
 * アイテムの下に小さな影（横長の楕円）を描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left マスの左上（デバイスピクセル）
 * @param {number} top
 * @param {number} cell 1 マスの大きさ
 */
export function drawItemShadow(ctx, left, top, cell) {
  const s = ITEM_MARK.shadow;
  ctx.globalAlpha = s.alpha;
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.ellipse(left + cell / 2, top + cell * s.y, (cell * s.width) / 2, (cell * s.height) / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * 仲間の足元の細い輪。足や体を隠さないよう、どの駒の絵よりも先に描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} foot 足元の中心（デバイスピクセル）
 * @param {number} body 駒の占有範囲の一辺
 * @param {number} scale 盤面の 1 ドットの大きさ
 * @param {"small" | "large"} size 絵の大きさ
 */
export function drawAllyRing(ctx, foot, body, scale, size) {
  const { w, h } = ALLY_RING[size];
  const line = ALLY_RING.width * scale;
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y, (body * w - line) / 2, (body * h - line) / 2, 0, 0, Math.PI * 2);
  ctx.strokeStyle = ALLY_RING.color;
  ctx.lineWidth = line;
  ctx.stroke();
}

/**
 * けしかけた敵を囲む四隅のかぎ。大きい敵は体の全体を囲む。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/body.js").Body} m
 * @param {number} cell 1 マスの大きさ
 * @param {number} scale 1 ドットの大きさ
 */
export function drawQuarryMark(ctx, m, cell, scale) {
  const { color, rim, length, width, out } = QUARRY_MARK;
  const side = sizeOf(m) * cell + out * 2 * scale;
  const [left, top] = [m.x * cell - out * scale, m.y * cell - out * scale];
  const [long, thick] = [length * scale, width * scale];
  for (const grow of [scale, 0]) { // 縁を先に描く
    ctx.fillStyle = grow > 0 ? rim : color;
    for (const right of [false, true]) for (const low of [false, true]) {
      const bar = (/** @type {number} */ w, /** @type {number} */ h) => ctx.fillRect((right ? left + side - w : left) - (right ? grow : 0), (low ? top + side - h : top) - (low ? grow : 0), w + grow, h + grow);
      bar(long, thick);
      bar(thick, long);
    }
  }
}

/** 駒に付ける印の種類 @typedef {"ally" | "offer"} UnitMark */

/**
 * 駒に付ける印。仲間は輪、申し出中はハート。敵と、魅了されて主人公側を攻撃する仲間（GD 83 章）には付けない。
 * @param {Pick<import("../core/reduce.js").GameState, "allies" | "offer">} state
 * @param {object} unit state の中の仲間・モンスター・申し出
 * @returns {UnitMark | null}
 */
export function unitMark(state, unit) {
  if (unit === state.offer) return "offer";
  const ally = state.allies.find((a) => a === unit);
  return ally && !ally.ail.enchant ? "ally" : null;
}

/** 申し出中のハート。絵のいちばん上のドットより上に置き、顔に重ねない @param {CanvasRenderingContext2D} ctx @param {import("./actor-draw.js").Figure} figure 申し出中のモンスターの絵 */
export function drawOfferHeart(ctx, figure) {
  const { color, rim, rimWidth, gap, rows } = OFFER_HEART;
  const { dot } = figure;
  const artTop = figure.top + figure.rows.findIndex((row) => /[^.]/u.test(row)) * figure.dotY;
  const left = Math.round(figure.left + ([...figure.rows[0]].length * figure.dotX - rows[0].length * dot) / 2);
  const top = Math.round(artTop - (gap + rimWidth + rows.length) * dot);
  const dots = (/** @type {number} */ grow) => rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") ctx.fillRect(left + x * dot - grow, top + y * dot - grow, dot + grow * 2, dot + grow * 2); }));
  ctx.fillStyle = rim;
  dots(rimWidth * dot);
  ctx.fillStyle = color;
  dots(0);
}

/**
 * ときどき光るきらめき（斜めの短い光の筋）。光る時刻はマスの座標でずらす。
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} at アイテムのマス
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 */
export function drawItemGlint(ctx, at, cell, scale, timeMs) {
  const g = ITEM_MARK.glint;
  const phase = (timeMs + (cellHash(at.x, at.y, 9) % g.everyMs)) % g.everyMs;
  if (phase >= g.glintMs) return;
  const t = phase / g.glintMs;
  ctx.globalAlpha = Math.sin(t * Math.PI);
  ctx.fillStyle = g.color;
  const [left, top] = [Math.round(at.x * cell + cell * g.x), Math.round(at.y * cell + cell * g.y)];
  for (let i = 0; i < g.size; i++) ctx.fillRect(left + (i - g.size / 2) * scale, top - (i - g.size / 2) * scale, scale * 1.5, scale);
  ctx.globalAlpha = 1;
}

/**
 * スキルを使う前の表示: 届くマス、当たる敵を囲む枠、当たらない敵の × （GD 223 章）、踏み込む先のマス（GD 249 章）、押した敵の行き先と、何にぶつかるかの印（GD 263 章）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/skill-choice.js").SkillReach} reach
 * @param {number} cell
 * @param {number} scale
 */
export function drawReach(ctx, { cells, hits, misses, landings = [], pushes = [] }, cell, scale) {
  drawPreview(ctx, cells, cell, scale);
  const { hit, miss, land, rim, push } = SKILL_PREVIEW;
  /** 暗い縁を付けた線 @param {readonly (readonly [number, number])[][]} paths @param {string} color @param {number} width */
  const lines = (paths, color, width) => {
    for (const [style, w] of /** @type {const} */ ([[rim, width + scale], [color, width]])) {
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (const path of paths) path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.lineCap = "square";
  const moved = pushes.filter(({ foe, to }) => to.x !== foe.x || to.y !== foe.y);
  for (const p of [...landings, ...moved.map(({ foe, to }) => ({ ...to, size: sizeOf(foe) }))]) {
    const n = sizeOf(p);
    const [l, t, r, b] = [p.x + land.inset, p.y + land.inset, p.x + n - land.inset, p.y + n - land.inset].map((v) => v * cell);
    ctx.globalAlpha = land.alpha;
    ctx.fillStyle = land.color;
    ctx.fillRect(l, t, r - l, b - t);
    ctx.globalAlpha = 1;
    lines([[[l, t], [r, t], [r, b], [l, b], [l, t]]], land.color, land.width * scale);
  }
  for (const m of misses) {
    const size = sizeOf(m) * cell, x = m.x * cell, y = m.y * cell;
    ctx.globalAlpha = miss.shade;
    ctx.fillStyle = rim;
    ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = 1;
    const r = (cell * miss.size) / 2, cx = x + size / 2, cy = y + size / 2;
    lines([[[cx - r, cy - r], [cx + r, cy + r]], [[cx + r, cy - r], [cx - r, cy + r]]], miss.color, miss.width * scale);
  }
  for (const m of hits) {
    const size = sizeOf(m) * cell, inset = (hit.width * scale) / 2, arm = cell * hit.arm;
    const [l, t, r, b] = [m.x * cell + inset, m.y * cell + inset, m.x * cell + size - inset, m.y * cell + size - inset];
    lines([[[l, t + arm], [l, t], [l + arm, t]], [[r - arm, t], [r, t], [r, t + arm]], [[r, b - arm], [r, b], [r - arm, b]], [[l + arm, b], [l, b], [l, b - arm]]], hit.color, hit.width * scale);
  }
  ctx.lineCap = "butt";
  for (const { foe, to, v } of moved) { // 敵の体の端から、止まるマスの枠まで
    const half = sizeOf(foe) / 2;
    const [from, end] = [{ x: foe.x + half + v.x * half, y: foe.y + half + v.y * half }, { x: to.x + half - v.x * (half - land.inset), y: to.y + half - v.y * (half - land.inset) }];
    ctx.setLineDash([push.trail.dash * scale, push.trail.dash * scale]);
    lines([[[from.x * cell, from.y * cell], [end.x * cell, end.y * cell]]], land.color, push.trail.width * scale);
  }
  ctx.setLineDash([]);
  for (const { foe, to, v, into, fixed } of pushes) { // ぶつかる側の端に置くので、8 方向を並べても重ならない
    const half = sizeOf(foe) / 2;
    if (fixed) drawDots(ctx, push.marks.fixed, { x: (foe.x + half) * cell, y: (foe.y + half) * cell }, scale, push.rimWidth);
    else if (into) drawDots(ctx, push.marks[into], { x: (to.x + half + v.x * half) * cell, y: (to.y + half + v.y * half) * cell }, scale, push.rimWidth);
  }
  ctx.restore();
}

/** ドットの印を、at を中心に暗い縁つきで描く @param {CanvasRenderingContext2D} ctx @param {Readonly<{ color: string, rows: readonly string[] }>} mark @param {Point} at @param {number} dot @param {number} rimWidth */
function drawDots(ctx, { color, rows }, at, dot, rimWidth) {
  const left = Math.round(at.x - (rows[0].length * dot) / 2);
  const top = Math.round(at.y - (rows.length * dot) / 2);
  for (const [style, grow] of /** @type {const} */ ([[SKILL_PREVIEW.rim, rimWidth * dot], [color, 0]])) {
    ctx.fillStyle = style;
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") ctx.fillRect(left + x * dot - grow, top + y * dot - grow, dot + grow * 2, dot + grow * 2); }));
  }
}

/**
 * スキルの範囲のマスをうっすら塗り、外周に細い縁を付ける。
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly Point[]} cells
 * @param {number} cell
 * @param {number} scale
 */
function drawPreview(ctx, cells, cell, scale) {
  const has = new Set(cells.map((c) => `${c.x},${c.y}`));
  const inside = (/** @type {number} */ x, /** @type {number} */ y) => has.has(`${x},${y}`);
  ctx.fillStyle = SKILL_PREVIEW.color;
  for (const c of cells) {
    ctx.globalAlpha = SKILL_PREVIEW.alpha;
    ctx.fillRect(c.x * cell, c.y * cell, cell, cell);
    ctx.globalAlpha = SKILL_PREVIEW.edgeAlpha;
    const w = scale;
    if (!inside(c.x, c.y - 1)) ctx.fillRect(c.x * cell, c.y * cell, cell, w);
    if (!inside(c.x, c.y + 1)) ctx.fillRect(c.x * cell, (c.y + 1) * cell - w, cell, w);
    if (!inside(c.x - 1, c.y)) ctx.fillRect(c.x * cell, c.y * cell, w, cell);
    if (!inside(c.x + 1, c.y)) ctx.fillRect((c.x + 1) * cell - w, c.y * cell, w, cell);
  }
  ctx.globalAlpha = 1;
}
