// 大きい地図の、どこをどの大きさで映すか（GD 61 章）。画面の位置と地図の位置の計算はここだけに置き、描画と押した判定で同じものを使う。DOM は使わない。
import { MAP_VIEW } from "../data/map-view.js";

/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {{ width: number, height: number }} Size */
/** 見ている所。rate は全体が見える大きさの何倍か、x・y は左上に映すマス（小数）。 @typedef {{ rate: number, x: number, y: number }} MapLook */
/** 映し方（デバイスピクセルの整数）。cell は 1 マス、width・height は映す広さ、left・top は地図の左上から映す所の左上まで @typedef {{ cell: number, width: number, height: number, left: number, top: number }} MapLens */

const clamp = (/** @type {number} */ v, /** @type {number} */ min, /** @type {number} */ max) => Math.max(min, Math.min(max, v));

/** 開いたときの見え方（地図の全体） @returns {MapLook} */
export const wholeMap = () => ({ rate: 1, x: 0, y: 0 });

/** 拡大率を、全体が見える大きさから上限までに収める @param {number} rate */
export const clampRate = (rate) => clamp(rate, 1, MAP_VIEW.maxZoom);

/**
 * 地図の全体が収まる、いちばん大きい 1 マス（GD 238 章）。マスの形が崩れないように、デバイスピクセルの整数にする。
 * @param {Size} room 地図に使える広さ（CSS px） @param {Size} map マス数 @param {number} ratio CSS px あたりのデバイスピクセル
 * @returns {number} デバイスピクセル（1 以上の整数）
 */
export const fitCellPx = (room, map, ratio) => Math.max(1, Math.floor(Math.min((room.width * ratio) / map.width, (room.height * ratio) / map.height)));

/**
 * 見ている所から、映し方を決める。地図の外は映さない。
 * @param {MapLook} look @param {Size} room 地図に使える広さ（CSS px） @param {Size} map マス数 @param {number} ratio CSS px あたりのデバイスピクセル
 * @returns {MapLens}
 */
export function mapLens(look, room, map, ratio) {
  const cell = Math.round(fitCellPx(room, map, ratio) * clampRate(look.rate));
  const [width, height] = [Math.min(map.width * cell, Math.floor(room.width * ratio)), Math.min(map.height * cell, Math.floor(room.height * ratio))];
  return {
    cell, width, height,
    left: clamp(Math.round(look.x * cell), 0, map.width * cell - width),
    top: clamp(Math.round(look.y * cell), 0, map.height * cell - height),
  };
}

/** 地図の位置（マス、小数）を、映す所の左上からの位置（デバイスピクセル）に直す @param {MapLens} lens @param {Point} at @returns {Point} */
export const toLens = (lens, at) => ({ x: at.x * lens.cell - lens.left, y: at.y * lens.cell - lens.top });

/** toLens の逆 @param {MapLens} lens @param {Point} p @returns {Point} */
export const fromLens = (lens, p) => ({ x: (p.x + lens.left) / lens.cell, y: (p.y + lens.top) / lens.cell });

/** 地図の位置 at が、映す所の p に来る見え方 @param {MapLens} lens 拡大率を決めたあとの映し方 @param {number} rate @param {Point} at @param {Point} p @returns {MapLook} */
export const lookWith = (lens, rate, at, p) => ({ rate, x: at.x - p.x / lens.cell, y: at.y - p.y / lens.cell });
