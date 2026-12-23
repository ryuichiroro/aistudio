// 入れ替わりの風（GD 249.3）: マスを回り込む細い風の筋と、舞う若葉。色と数は data/heroes.js の wind。
import { particles } from "@kit/fx";
import { heroKit } from "../data/heroes.js";

/** @typedef {{ kind: "wind", at: import("@kit/grid").Point, wind: import("../data/heroes.js").Wind, seed: number, light: boolean }} WindEffect */

/**
 * 入れ替わりの事実から作る、2 つのマスの風。風の出ない入れ替わりと、風を持たない主人公なら空。
 * @param {Extract<import("../core/log.js").GameEvent, { kind: "swap" }>} e
 * @param {import("../data/heroes.js").HeroId | undefined} hero
 * @param {boolean} light 動きを減らす設定か
 * @returns {WindEffect[]}
 */
export function windEffects(e, hero, light) {
  const wind = heroKit(hero)?.wind;
  if (!wind || !e.wind) return [];
  return [e.from, e.to].map((at) => ({ kind: "wind", at, wind, seed: at.x * 31 + at.y * 17, light }));
}

/**
 * 原点（マスの中心）に描く。動きを減らす設定では、同じ形のまま薄れて消える。
 * @param {CanvasRenderingContext2D} ctx @param {WindEffect} e @param {number} t @param {number} cell @param {number} [count] 粒の数の倍率
 * @returns {number} 描いた葉の数
 */
export function drawWind(ctx, { wind, seed, light }, t, cell, count = 1) {
  const move = light ? 0.5 : t;
  const fade = 1 - t * t;
  const dot = cell / 16;
  ctx.lineCap = "round";
  for (let i = 0; i < wind.streaks; i++) { // 平たい輪の一部を、高さを変えて回す
    const turn = (i / wind.streaks + move * wind.spin) * Math.PI * 2;
    const y = (0.32 - (i + 0.5) / wind.streaks * 0.75) * cell;
    const radius = wind.radius * cell * (0.75 + 0.25 * move);
    for (const [color, width, alpha] of /** @type {const} */ ([[wind.rim, 2.4, 0.75], [wind.core, 1, 1]])) {
      ctx.globalAlpha = fade * alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, width * dot);
      ctx.beginPath();
      ctx.ellipse(0, y, radius, radius * 0.34, 0, turn, turn + Math.PI * 0.95);
      ctx.stroke();
    }
  }
  const leaves = Math.round(wind.leaves * count);
  particles(seed, leaves, move, wind.radius * 1.3 * cell).forEach((p, i) => {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = i % 2 === 0 ? wind.rim : wind.leaf;
    ctx.translate(Math.round(p.x), Math.round(p.y - move * cell * 0.25));
    ctx.rotate(i * 1.7 + (light ? 0 : t * 5));
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.7 * dot, 0.8 * dot, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  return leaves;
}
