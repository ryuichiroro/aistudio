// ボス部屋のタイル選び（GD 13.2）: 部屋の内側は絨毯（中央に魔法陣）、囲む壁は赤い目地の石壁（角は柱、上の壁に燭台）。DOM を使わない。
import { pickFrame } from "@kit/pixel";
import { TILE } from "../data/dungeon.js";
import { BOSS_TILES } from "../data/sprites/index.js";
import { bossInfo } from "../data/bosses.js";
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
 */
export function drawBossMarks(ctx, state, visible, cell, scale, timeMs) {
  const width = state.map.width;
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
  ctx.restore();
}
