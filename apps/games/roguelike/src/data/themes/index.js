// 景色（テーマ）の一覧（GD 22.2）。景色を増やすときはファイルを足して THEMES に 1 件足す。描画と core は景色の中身を知らずにここを引く。
import { MOSS_CAVE_THEME } from "./moss-cave.js";
import { SUNKEN_RUINS_THEME } from "./sunken-ruins.js";
import { CRYSTAL_MINE_THEME } from "./crystal-mine.js";
import { FROZEN_HOLLOW_THEME } from "./frozen-hollow.js";
import { EMBER_RIFT_THEME } from "./ember-rift.js";
import { OLD_CASTLE_THEME } from "./old-castle.js";
import { ROOT_HOLLOW_THEME } from "./root-hollow.js";
import { MUSHROOM_GROTTO_THEME } from "./mushroom-grotto.js";
import { SAND_TEMPLE_THEME } from "./sand-temple.js";
import { BONE_VALE_THEME } from "./bone-vale.js";
import { GEM_VAULT_THEME } from "./gem-vault.js";
import { PALM_SHORE_THEME } from "./palm-shore.js";
import { STAR_SHRINE_THEME } from "./star-shrine.js";
import { GEAR_KEEP_THEME } from "./gear-keep.js";
import { THEME_LOOKS, shiftColor } from "./looks.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/**
 * 舞う粒の演出。color はパレットの記号、vx / vy は 1 秒に進むマス数（下・右が正）、size はドット、twinkle は明滅するか
 * @typedef {Readonly<{ color: string, count: number, vx: number, vy: number, size: number, twinkle: boolean }>} ThemeParticles
 */
/**
 * 景色 1 つ。floors は出てくる階の範囲（両端を含む）、boss はボス階専用。palettes の記号は床 a b c・壁 W w s m・階段 e f d・飾り p q r g・床に散らす飾り h k（床に近い暗い色。アイテムと見分けやすく）。
 * decos は飾り（name は id、label はツールチップに出す名前。block なら通れない。core が部屋ごとに blockers の範囲の数だけ置く。通れるものは描画が decoRate の割合で床に散らす）。
 * map はミニマップと全体マップの床・壁の色（パレットの記号）、song はこの景色の通常曲の名前（data/music の NORMAL_SONGS。GD 23 章）、songs は 2 曲目からの曲（階ごとに song から順に交互）
 * @typedef {Readonly<{
 *   id: string, name: string, floors: readonly [number, number] | readonly number[], boss: boolean, song: string, songs?: readonly string[],
 *   palettes: Readonly<{ lit: Palette, seen: Palette }>,
 *   floor: readonly Pixmap[], wall: readonly Pixmap[],
 *   decos: readonly Readonly<{ name: string, label: string, block: boolean, rows: Pixmap }>[],
 *   decoRate: number, blockers: readonly number[],
 *   particles: ThemeParticles,
 *   map: Readonly<{ floor: string, wall: string }>,
 * }>} Theme
 */

/** 全景色（並びは選ぶときの順） @type {readonly Theme[]} */
export const THEMES = Object.freeze([
  MOSS_CAVE_THEME, SUNKEN_RUINS_THEME, CRYSTAL_MINE_THEME, FROZEN_HOLLOW_THEME, EMBER_RIFT_THEME,
  ROOT_HOLLOW_THEME, MUSHROOM_GROTTO_THEME, SAND_TEMPLE_THEME, BONE_VALE_THEME,
  GEM_VAULT_THEME, PALM_SHORE_THEME, OLD_CASTLE_THEME, STAR_SHRINE_THEME, GEAR_KEEP_THEME,
]);

/**
 * 見た目違いのパレット（only の記号だけ、なければ全部の色を変える）。
 * @param {Palette} palette
 * @param {import("./looks.js").ThemeLook} look
 * @returns {Palette}
 */
function shiftPalette(palette, look) {
  return Object.freeze(Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, v && (!look.only || look.only.includes(k)) ? shiftColor(v, look) : v])));
}

/** `id:番号` → 見た目違いの景色（名前とパレットだけ違う） @type {ReadonlyMap<string, Theme>} */
const LOOKED = new Map(THEMES.flatMap((t) => (THEME_LOOKS[t.id] ?? []).map((look, i) => [`${t.id}:${i + 1}`, Object.freeze({
  ...t, name: look.name, palettes: Object.freeze({ lit: shiftPalette(t.palettes.lit, look), seen: shiftPalette(t.palettes.seen, look) }),
})])));

/**
 * id の景色。`id:番号`（themeKey の形）なら見た目違い。知らない id なら最初の景色。
 * @param {string} id
 * @returns {Theme}
 */
export function themeById(id) {
  return LOOKED.get(id) ?? THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/**
 * 景色の見た目の数（もとの色 + 見た目違い）。
 * @param {string} id
 * @returns {number}
 */
export function lookCount(id) {
  return 1 + (THEME_LOOKS[id]?.length ?? 0);
}

/**
 * 描画で使う景色のキー（look が 0 ならもとの id、ほかは `id:look`）。themeById に渡す。
 * @param {string} id
 * @param {number} [look]
 * @returns {string}
 */
export function themeKey(id, look = 0) {
  return look > 0 ? `${id}:${look}` : id;
}

/**
 * その階に出てくる景色（ボス階ならボス専用のものだけ、それ以外は floors の範囲に入るボス専用でないもの）。
 * @param {number} floor
 * @param {boolean} bossFloor
 * @returns {Theme[]}
 */
export function themesForFloor(floor, bossFloor) {
  return THEMES.filter((t) => (bossFloor ? t.boss : !t.boss && floor >= t.floors[0] && floor <= t.floors[1]));
}

/**
 * その階で流す景色の曲: song と songs を、景色の最初の階から順に 1 階ずつ交互に（GD 23 章）。
 * @param {Theme} theme
 * @param {number} floor
 * @returns {string}
 */
export function floorSong(theme, floor) {
  const list = [theme.song, ...(theme.songs ?? [])];
  return list[Math.max(0, floor - theme.floors[0]) % list.length];
}
