// 冒険中の画面（文字・ボタン・盤面）の表示倍率。タイトルとそこから開く窓は 1 倍（GD 203 章）。#app に CSS の zoom を掛ける。
// 掛けた中の px はすべて倍率ぶん大きくなるので、clientWidth などは「倍率で割った広さ」を返す。マウスの位置と getBoundingClientRect は画面の px のまま。
import { SHEET_FIT, UI_SCALE } from "../data/view.js";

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
  root.style.setProperty("--px", `calc(1px / ${current})`); // 画面上の 1px（buttons.css・help.css）
  root.style.setProperty("--unzoom", String(1 / current)); // 倍率を打ち消す（help.css）
  root.style.setProperty("--vw", `calc(1vw / ${current})`);
  root.style.setProperty("--dvh", `calc(1dvh / ${current})`);
}

/**
 * 中身が高さに収まる、いちばん大きい縮小率（0.01 刻み）。縮めると横に並ぶ列が増えて高さも変わるので、比例では決めず、候補ごとに並べ直した結果を fits で確かめる。
 * 画面の倍率と掛けて SHEET_FIT.minScale 倍より小さくはしない（残りはスクロール）。
 * @param {(zoom: number) => boolean} fits その縮小率で並べ直して、収まったか @param {number} scale 画面の表示倍率 @returns {number} 1 以下
 */
export function fitZoom(fits, scale) {
  if (scale <= SHEET_FIT.minScale || fits(1)) return 1;
  let low = Math.ceil((SHEET_FIT.minScale / scale) * 100 - 1e-6); // 収まる大きさか、下限
  let high = 100; // 収まらない大きさ
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (fits(middle / 100)) low = middle;
    else high = middle;
  }
  return low / 100;
}

/** ステータス画面の列が、横に 2 つ並ばない幅か（スマホ）。 @param {number} width 表示領域の幅（倍率で割った px） @param {boolean} [hero] 自分のステータスか @returns {boolean} */
export const sheetStacked = (width, hero = false) => width * SHEET_FIT.widthRatio < (hero ? SHEET_FIT.heroLeft + SHEET_FIT.heroRight : SHEET_FIT.columnMin * 2) + SHEET_FIT.frame;

/** 重ねた画面を、中身が高さに収まるように縮める（on が false なら等倍に戻す）。大きさの上限は var(--vw)・var(--dvh) で決めておくこと。 @param {HTMLElement} element @param {boolean} on @param {HTMLElement} [body] 縦に送る所 */
export function fitHeight(element, on, body = element) {
  const top = body.scrollTop;
  const set = (/** @type {number} */ zoom) => {
    element.style.setProperty("zoom", String(zoom));
    element.style.setProperty("--px", `calc(1px / ${current * zoom})`);
    element.style.setProperty("--vw", `calc(1vw / ${current * zoom})`);
    element.style.setProperty("--dvh", `calc(1dvh / ${current * zoom})`);
  };
  const fits = (/** @type {number} */ zoom) => { set(zoom); return body.scrollHeight <= body.clientHeight; };
  set(on ? fitZoom(fits, current) : 1);
  body.scrollTop = top;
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
