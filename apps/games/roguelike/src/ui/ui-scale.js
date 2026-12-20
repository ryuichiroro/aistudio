// 冒険中の画面（文字・ボタン・盤面）の表示倍率。タイトルとそこから開く窓は 1 倍（GD 203 章）。#app に CSS の zoom を掛ける。
// 掛けた中の px はすべて倍率ぶん大きくなるので、clientWidth などは「倍率で割った広さ」を返す。マウスの位置と getBoundingClientRect は画面の px のまま。
import { UI_SCALE } from "../data/view.js";

let current = 1;

/**
 * 表示領域の大きさから倍率を決める。広い画面は max 倍、中身が minWidth×minHeight より狭くなる画面はその手前まで、スマホは 1 倍。
 * @param {number} width 表示領域の幅（CSS px） @param {number} height @returns {number} 1〜UI_SCALE.max
 */
export function uiScale(width, height) {
  const fit = Math.min(UI_SCALE.max, width / UI_SCALE.minWidth, height / UI_SCALE.minHeight);
  return Math.max(1, Math.floor(fit / UI_SCALE.step + 1e-6) * UI_SCALE.step);
}

/** 今の表示領域に合わせて倍率を掛ける。inRun は冒険中か（タイトルでは掛けない）。画面の広さを使う長さは、vw・dvh の代わりに var(--vw)・var(--dvh) を使う（倍率で割ってある）。 @param {HTMLElement} root @param {boolean} inRun */
export function applyUiScale(root, inRun) {
  const { clientWidth, clientHeight } = document.documentElement;
  current = inRun ? uiScale(clientWidth, clientHeight) : 1;
  root.style.setProperty("zoom", String(current));
  root.style.setProperty("--vw", `calc(1vw / ${current})`);
  root.style.setProperty("--dvh", `calc(1dvh / ${current})`);
}

/** @returns {number} 今の表示倍率 */
export const currentUiScale = () => current;

/** @returns {number} 倍率を掛けた中の 1px あたりのデバイスピクセル（canvas をぼかさずに描くため） */
export const pixelRatio = () => (globalThis.devicePixelRatio || 1) * current;

/** 画面上の点を、root の左上からの位置（倍率を掛けた中の px）に直す。 @param {HTMLElement} root @param {number} clientX @param {number} clientY */
export function pointIn(root, clientX, clientY) {
  const { left, top } = root.getBoundingClientRect();
  return { x: (clientX - left) / current, y: (clientY - top) / current };
}
