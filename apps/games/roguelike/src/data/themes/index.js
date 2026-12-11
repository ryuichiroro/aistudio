// 景色（テーマ）の一覧（GD 22.2）。景色を増やすときはファイルを足して THEMES に 1 件足す。描画と core は景色の中身を知らずにここを引く。
import { MOSS_CAVE_THEME } from "./moss-cave.js";
import { SUNKEN_RUINS_THEME } from "./sunken-ruins.js";
import { CRYSTAL_MINE_THEME } from "./crystal-mine.js";
import { FROZEN_HOLLOW_THEME } from "./frozen-hollow.js";
import { EMBER_RIFT_THEME } from "./ember-rift.js";
import { OLD_CASTLE_THEME } from "./old-castle.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/**
 * 舞う粒の演出。color はパレットの記号、vx / vy は 1 秒に進むマス数（下・右が正）、size はドット、twinkle は明滅するか
 * @typedef {Readonly<{ color: string, count: number, vx: number, vy: number, size: number, twinkle: boolean }>} ThemeParticles
 */
/**
 * 景色 1 つ。floors は出てくる階の範囲（両端を含む）、boss はボス階専用。palettes の記号は床 a b c・壁 W w s m・階段 e f d・飾り p q r g・床に散らす飾り h k（床に近い暗い色。アイテムと見分けやすく）。
 * decos は飾り（name は id、label はツールチップに出す名前。block なら通れない。core が部屋ごとに blockers の範囲の数だけ置く。通れるものは描画が decoRate の割合で床に散らす）。
 * map はミニマップと全体マップの床・壁の色（パレットの記号）、song はこの景色の通常曲の名前（data/music の NORMAL_SONGS。GD 23 章）
 * @typedef {Readonly<{
 *   id: string, name: string, floors: readonly [number, number] | readonly number[], boss: boolean, song: string,
 *   palettes: Readonly<{ lit: Palette, seen: Palette }>,
 *   floor: readonly Pixmap[], wall: readonly Pixmap[],
 *   decos: readonly Readonly<{ name: string, label: string, block: boolean, rows: Pixmap }>[],
 *   decoRate: number, blockers: readonly number[],
 *   particles: ThemeParticles,
 *   map: Readonly<{ floor: string, wall: string }>,
 * }>} Theme
 */

/** 全景色（並びは選ぶときの順） @type {readonly Theme[]} */
export const THEMES = Object.freeze([MOSS_CAVE_THEME, SUNKEN_RUINS_THEME, CRYSTAL_MINE_THEME, FROZEN_HOLLOW_THEME, EMBER_RIFT_THEME, OLD_CASTLE_THEME]);

/**
 * id の景色。知らない id なら最初の景色。
 * @param {string} id
 * @returns {Theme}
 */
export function themeById(id) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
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
