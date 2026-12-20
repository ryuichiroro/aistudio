// ボス部屋のタイル選び（GD 13.2）: 部屋の内側は絨毯（中央に魔法陣）、囲む壁は赤い目地の石壁（角は柱、上の壁に燭台）。DOM を使わない。
import { pickFrame } from "@kit/pixel";
import { fromIndex } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { BOSS_TILES } from "../data/sprites/index.js";
import { bossInfo } from "../data/bosses.js";
import { VINNAGI_TERRAIN } from "../data/board-view.js";
import { FX, FX_COLORS } from "../data/fx.js";
import { spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("../core/dungeon.js").Room} Room */

/**
 * ボス部屋（内側と囲む壁）のマスなら、下から順に重ねる絵の並び。部屋の外なら null。
 * @param {Room} room
 * @param {number} tile マスの種類
 * @param {number} x
 * @param {number} y
 * @param {boolean} lit 見えているか（暗い版のパレットを選ぶ）
 * @param {number} timeMs 燭台の炎のコマ
 * @param {string} [boss] 大ボスの種族（絨毯の色が変わる。GD 25 章）
 * @returns {{ rows: Pixmap, palette: Palette }[] | null}
 */
export function bossTileLayers(room, tile, x, y, lit, timeMs, boss) {
  const left = room.x - 1;
  const right = room.x + room.w;
  const top = room.y - 1;
  const bottom = room.y + room.h;
  if (x < left || x > right || y < top || y > bottom) return null;
  const palettes = bossPalettes(boss);
  const palette = lit ? palettes.lit : palettes.seen;
  const B = BOSS_TILES;
  if (tile !== TILE.wall) {
    const layers = [{ rows: pick(B.floor, x, y), palette }];
    const center = x === room.x + Math.floor(room.w / 2) && y === room.y + Math.floor(room.h / 2);
    if (center) layers.push({ rows: B.circle, palette });
    if (tile === TILE.block) layers.push({ rows: B.pillar, palette }); // 突風をしのぐ柱（GD 105 章）
    if (tile === TILE.icePillar) {
      const ice = VINNAGI_TERRAIN.ice;
      layers.push({ rows: ice.rows, palette: lit ? ice.palette : ice.seen });
    }
    return layers;
  }
  const corner = (x === left || x === right) && (y === top || y === bottom);
  if (corner) return [{ rows: B.pillar, palette }];
  const layers = [{ rows: pick(B.wall, x, y), palette }];
  if (y === top && (x - room.x) % B.candleEvery === 1) layers.push({ rows: pickFrame(B.candle, timeMs + x * 97, B.candleFrameMs), palette });
  return layers;
}

/**
 * 模様違いを座標から決める。
 * @param {readonly Pixmap[]} variants
 * @param {number} x
 * @param {number} y
 * @returns {Pixmap}
 */
function pick(variants, x, y) {
  const hash = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
  return variants[hash % variants.length];
}

/** 大ボスごとの部屋のパレット（作ったものを使い回す） @type {Map<string, { lit: Palette, seen: Palette }>} */
const paletteCache = new Map();

/**
 * 大ボスの部屋のパレット: BOSS_TILES の色を、そのボスの絨毯の色で上書きしたもの。
 * @param {string} [boss]
 * @returns {{ lit: Palette, seen: Palette }}
 */
export function bossPalettes(boss) {
  const carpet = boss ? bossInfo(boss)?.carpet : undefined;
  if (!boss || !carpet) return BOSS_TILES.palettes;
  let p = paletteCache.get(boss);
  if (!p) {
    p = { lit: { ...BOSS_TILES.palettes.lit, ...carpet.lit }, seen: { ...BOSS_TILES.palettes.seen, ...carpet.seen } };
    paletteCache.set(boss, p);
  }
  return p;
}

/**
 * ボス部屋の仕掛けと予告を描く: 燭台（灯っていれば炎が揺れ、消えていれば暗い）、大ボスが予告したマス（赤く明滅）。見えているマスだけ。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/reduce.js").GameState} state
 * @param {Set<number>} visible
 * @param {number} cell
 * @param {number} scale
 * @param {number} timeMs
 * @param {boolean} [reduced] 動きを減らす
 */
export function drawBossMarks(ctx, state, visible, cell, scale, timeMs, reduced = false) {
  const width = state.map.width;
  drawVinnagiGround(ctx, state, visible, cell, scale, reduced ? 0 : timeMs);
  for (const c of state.candles) {
    if (!visible.has(c.y * width + c.x)) continue;
    const rows = c.lit ? pickFrame(BOSS_TILES.candle, timeMs + c.x * 97, BOSS_TILES.candleFrameMs) : BOSS_TILES.candle[0];
    ctx.drawImage(spriteCanvas(rows, c.lit ? BOSS_TILES.palettes.lit : BOSS_TILES.palettes.seen, scale), c.x * cell, c.y * cell);
  }
  const wave = (Math.sin((timeMs / FX.omen.periodMs) * Math.PI * 2) + 1) / 2;
  ctx.save();
  ctx.fillStyle = FX_COLORS.omen;
  ctx.globalAlpha = FX.omen.minAlpha + (FX.omen.maxAlpha - FX.omen.minAlpha) * wave;
  for (const m of state.monsters) {
    for (const p of m.omen?.cells ?? []) if (visible.has(p.y * width + p.x)) ctx.fillRect(p.x * cell, p.y * cell, cell, cell);
  }
  const aurora = state.monsters.find((m) => m.vinnagiForm === 2 && m.omen);
  const room = state.bossRoom;
  if (aurora?.omen && room) {
    const style = VINNAGI_TERRAIN.aurora;
    const centerX = room.x + Math.floor(room.w / 2);
    const centerY = room.y + Math.floor(room.h / 2);
    const widthPx = style.size * scale;
    ctx.globalAlpha = style.alpha;
    for (const p of aurora.omen.cells) {
      if (!visible.has(p.y * width + p.x)) continue;
      const dx = p.x - centerX;
      const dy = p.y - centerY;
      const marked = aurora.diagonal ? Math.abs(dx) === Math.abs(dy) : Math.abs(dx) === 1 || dy === 0;
      if (!marked) continue;
      ctx.fillStyle = dx < 0 ? style.cold : style.warm;
      const inset = Math.floor((cell - widthPx) / 2);
      ctx.fillRect(p.x * cell + inset, p.y * cell + inset, widthPx, widthPx);
    }
  }
  for (const m of state.monsters) for (const p of m.omen?.rocks ?? []) if (visible.has(p.y * width + p.x)) drawRockOmen(ctx, p.x * cell, p.y * cell, cell, scale, timeMs + p.x * 131 + p.y * 57);
  ctx.restore();
}

/**
 * 見えている床に霜・陽炎、水たまり、炎を重ねる。技の予告と駒はこの上に描く。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("../core/reduce.js").GameState} state
 * @param {Set<number>} visible
 * @param {number} cell
 * @param {number} scale
 * @param {number} timeMs
 */
function drawVinnagiGround(ctx, state, visible, cell, scale, timeMs) {
  const { bossRoom: room, vinnagi, map } = state;
  if (!room || !vinnagi) return;
  const { frost, heat, safe, shimmer, water, fire } = VINNAGI_TERRAIN;
  const boss = state.monsters.find((m) => m.vinnagiForm !== undefined);
  if ((boss?.vinnagiForm ?? 0) >= 2) {
    const center = room.x + Math.floor(room.w / 2);
    const shimmerStep = Math.floor(timeMs / shimmer.periodMs);
    ctx.save();
    for (const tile of visible) {
      if (map.tiles[tile] !== TILE.floor) continue;
      const { x, y } = fromIndex(tile, map.width);
      if (x < room.x || x >= room.x + room.w || y < room.y || y >= room.y + room.h) continue;
      const left = x * cell;
      const top = y * cell;
      if (x === center) {
        ctx.fillStyle = safe.color;
        ctx.globalAlpha = safe.alpha;
        ctx.fillRect(left, top, safe.edge * scale, safe.dash * scale);
        ctx.fillRect(left + cell - safe.edge * scale, top, safe.edge * scale, safe.dash * scale);
        continue;
      }
      const style = x < center ? frost : heat;
      ctx.globalAlpha = style.alpha;
      ctx.fillStyle = style.color;
      ctx.fillRect(left, top, cell, cell);
      const alternate = (x + y + shimmerStep) % 2 === 0;
      const px = left + (alternate ? shimmer.firstX : shimmer.nextX) * scale;
      const py = top + (alternate ? shimmer.firstY : shimmer.nextY) * scale;
      ctx.globalAlpha = style.shimmerAlpha;
      ctx.fillStyle = style.detail;
      ctx.fillRect(px, py, scale, scale);
      if (x < center) ctx.fillRect(px - scale, py + scale, scale * 3, scale);
      else ctx.fillRect(px + scale, py - scale, scale, scale);
    }
    ctx.restore();
  }
  for (const p of vinnagi.water) {
    if (visible.has(p.y * map.width + p.x)) ctx.drawImage(spriteCanvas(water.rows, water.palette, scale), p.x * cell, p.y * cell);
  }
  for (const p of vinnagi.fire) {
    if (visible.has(p.y * map.width + p.x)) ctx.drawImage(spriteCanvas(fire.rows, fire.palette, scale), p.x * cell, p.y * cell);
  }
}

/**
 * 挟み撃ちで露出した星を、踏み込みや反動で動く駒の胸に重ねる。
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("./actor-draw.js").Figure} figure
 */
export function drawExposedStar(ctx, figure) {
  const s = VINNAGI_TERRAIN.exposed;
  const x = Math.round(figure.left + figure.rows[0].length * figure.dotX / 2);
  const y = Math.round(figure.top + figure.rows.length * figure.dotY * s.centerY);
  const dot = figure.dot;
  const reach = s.length * dot;
  const width = s.width * dot;
  const rim = s.rim * dot;
  ctx.fillStyle = s.outer;
  ctx.fillRect(x - reach - rim, y - width / 2 - rim, (reach + rim) * 2, width + rim * 2);
  ctx.fillRect(x - width / 2 - rim, y - reach - rim, width + rim * 2, (reach + rim) * 2);
  ctx.fillStyle = s.rays;
  ctx.fillRect(x - reach, y - width / 2, reach * 2, width);
  ctx.fillRect(x - width / 2, y - reach, width, reach * 2);
  ctx.fillStyle = s.center;
  ctx.fillRect(x - width / 2, y - width / 2, width, width);
}

/**
 * 落ちてくる岩の予告: 床の影と、その上でゆれる岩（突進の通り道と見分ける）。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} left マスの左上
 * @param {number} top
 * @param {number} cell
 * @param {number} scale 1 ドットの大きさ
 * @param {number} timeMs
 */
function drawRockOmen(ctx, left, top, cell, scale, timeMs) {
  const { shadow, size, top: rest, sway, periodMs } = FX.rockOmen;
  const wave = (Math.sin((timeMs / periodMs) * Math.PI * 2) + 1) / 2;
  ctx.fillStyle = FX_COLORS.rock.edge;
  ctx.globalAlpha = shadow.alpha;
  ctx.beginPath();
  ctx.ellipse(left + cell / 2, top + cell * shadow.y, (cell * shadow.w) / 2, (cell * shadow.h) / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  const side = Math.round(cell * size);
  const x = Math.round(left + (cell - side) / 2);
  const y = Math.round(top + cell * (rest + sway * wave));
  ctx.globalAlpha = 1;
  ctx.fillRect(x - scale, y, side + scale * 2, side);
  ctx.fillRect(x, y - scale, side, side + scale * 2);
  ctx.fillStyle = FX_COLORS.rock.body;
  ctx.fillRect(x, y, side, side);
}
