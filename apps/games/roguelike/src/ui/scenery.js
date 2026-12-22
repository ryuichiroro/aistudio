// 景色の描き方（GD 22.2）: マスに重ねる絵の並びと、舞う粒の位置。景色の中身は data/themes から引くだけで、景色ごとの分岐はしない。DOM を使わない。
import { TILE } from "../data/dungeon.js";
import { STAIRS } from "../data/sprites/tiles.js";
import { AMBIENT } from "../data/fx.js";
import { MAP_GROUND } from "../data/first-steps.js";
import { themeById } from "../data/themes/index.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("../data/themes/index.js").Theme} Theme */

/**
 * 座標から決まる 0 以上の整数（同じマスは常に同じ値）。
 * @param {number} x
 * @param {number} y
 * @param {number} [salt]
 * @returns {number}
 */
export function cellHash(x, y, salt = 0) {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

/**
 * 景色のマス 1 つに下から重ねる絵。床・壁は模様違いを座標で選ぶ。通れない飾り（TILE.block）は床に飾りを重ね、
 * 床には decoRate の割合で通れる飾りを重ねる。
 * @param {string} themeId
 * @param {number} tile
 * @param {number} x
 * @param {number} y
 * @param {boolean} lit 見えているか
 * @returns {{ rows: Pixmap, palette: Palette }[]}
 */
export function themeTileLayers(themeId, tile, x, y, lit) {
  const theme = themeById(themeId);
  const palette = lit ? theme.palettes.lit : theme.palettes.seen;
  /** @param {readonly Pixmap[]} list */
  const pick = (list) => list[cellHash(x, y) % list.length];
  if (tile === TILE.wall) return [{ rows: pick(theme.wall), palette }];
  if (tile === TILE.stairs) return [{ rows: STAIRS, palette }];
  const layers = [{ rows: pick(theme.floor), palette }];
  const deco = decoAt(themeId, tile, x, y);
  if (deco) layers.push({ rows: deco.rows, palette });
  return layers;
}

/**
 * マスに描く飾り（通れない飾りのマスはその飾り、床は decoRate の割合で通れる飾り。なければ null）。themeTileLayers と同じものを選ぶ。
 * @param {string} themeId
 * @param {number} tile
 * @param {number} x
 * @param {number} y
 * @returns {Theme["decos"][number] | null}
 */
export function decoAt(themeId, tile, x, y) {
  const theme = themeById(themeId);
  if (tile === TILE.block) {
    const blocks = theme.decos.filter((d) => d.block);
    return blocks.length > 0 ? blocks[cellHash(x, y, 1) % blocks.length] : null;
  }
  if (tile !== TILE.floor) return null;
  const loose = theme.decos.filter((d) => !d.block);
  return loose.length > 0 && (cellHash(x, y, 2) % 1000) / 1000 < theme.decoRate ? loose[cellHash(x, y, 3) % loose.length] : null;
}

/** #rrggbb を、明るさ to の灰色へ rate だけ寄せる @param {string} hex @param {number} to @param {number} rate */
function mix(hex, to, rate) {
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - rate) + to * rate).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * ミニマップと全体マップの床・壁の色（景色のパレットから。床を明るく、壁を暗くして見分けやすくする。GD 214 章）。
 * @param {string} themeId
 * @returns {{ floor: string, wall: string }}
 */
export function mapColors(themeId) {
  const theme = themeById(themeId);
  const lit = theme.palettes.lit;
  return { floor: mix(String(lit[theme.map.floor]), 255, MAP_GROUND.floorLight), wall: mix(String(lit[theme.map.wall]), 0, MAP_GROUND.wallDark) };
}

/**
 * 舞う粒の位置と濃さ（盤面の左上を 0 とするデバイスピクセル）。数は盤面の広さに合わせ、「動きを減らす」では数と速さを落とす。
 * @param {string} themeId
 * @param {number} width 盤面の幅（デバイスピクセル）
 * @param {number} height
 * @param {number} cell 1 マスの大きさ（デバイスピクセル）
 * @param {number} timeMs
 * @param {boolean} reduced
 * @returns {{ x: number, y: number, size: number, alpha: number, color: string }[]}
 */
export function ambientParticles(themeId, width, height, cell, timeMs, reduced) {
  const p = themeById(themeId).particles;
  const cells = (width / cell) * (height / cell);
  const count = Math.round((p.count * cells) / AMBIENT.perCells * (reduced ? AMBIENT.reducedCount : 1));
  const speed = reduced ? AMBIENT.reducedSpeed : 1;
  const t = timeMs / 1000;
  const color = String(themeById(themeId).palettes.lit[p.color]);
  const size = Math.max(1, Math.round(p.size * cell / 16));
  const wrap = (/** @type {number} */ v, /** @type {number} */ m) => ((v % m) + m) % m;
  return Array.from({ length: count }, (_, i) => {
    const h = cellHash(i, 7, 11);
    const drift = 0.5 + (h % 100) / 100;
    const x = wrap((h % 997) / 997 * width + p.vx * drift * speed * t * cell, width);
    const y = wrap((cellHash(i, 3, 5) % 991) / 991 * height + p.vy * drift * speed * t * cell, height);
    const alpha = p.twinkle ? AMBIENT.alpha * (0.5 + 0.5 * Math.sin(t * AMBIENT.twinkleSpeed + i)) : AMBIENT.alpha;
    return { x: Math.round(x), y: Math.round(y), size, alpha, color };
  });
}
