// ボス部屋のタイル選び（GD 13.2）: 部屋の内側は絨毯（中央に魔法陣）、囲む壁は赤い目地の石壁（角は柱、上の壁に燭台）。DOM を使わない。
import { pickFrame } from "@kit/pixel";
import { TILE } from "../data/dungeon.js";
import { BOSS_TILES } from "../data/sprites/index.js";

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
 * @returns {{ rows: Pixmap, palette: Palette }[] | null}
 */
export function bossTileLayers(room, tile, x, y, lit, timeMs) {
  const left = room.x - 1;
  const right = room.x + room.w;
  const top = room.y - 1;
  const bottom = room.y + room.h;
  if (x < left || x > right || y < top || y > bottom) return null;
  const palette = lit ? BOSS_TILES.palettes.lit : BOSS_TILES.palettes.seen;
  const B = BOSS_TILES;
  if (tile !== TILE.wall) {
    const layers = [{ rows: pick(B.floor, x, y), palette }];
    const center = x === room.x + Math.floor(room.w / 2) && y === room.y + Math.floor(room.h / 2);
    if (center) layers.push({ rows: B.circle, palette });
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
