// 敵のメニューを出す位置（GD 238 章）: 主人公と選んだ敵の両方を隠さず、盤面の中に収める。計算は DOM を使わない。
import { sizeOf } from "../core/body.js";
import { pointIn } from "./ui-scale.js";

/** @typedef {{ left: number, top: number, width: number, height: number }} Rect */
/** 置いてよい範囲と、隠さない所（keep の先頭が選んだ敵。そのそばに出す） @typedef {{ area: Rect, keep: readonly Rect[] }} MenuSpace */

/** 隠さない所と、範囲の端とのすき間（px） */
const GAP = 4;
const end = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ v) => Math.max(from, Math.min(to, v));
/** 重なっている広さ @param {Rect} a @param {Rect} b */
const overlap = (a, b) => Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top));

/**
 * 敵の右、左、下、上の順に、範囲に収まって何も隠さない所を選ぶ。どれもだめなら、敵に沿って、反対の端か、主人公の手前か先までずらす。それもだめなら、範囲の中で隠す広さがいちばん小さい所。
 * @param {{ width: number, height: number }} size メニューの大きさ
 * @param {MenuSpace} space
 * @param {number} [prefer] 前に選んだ side。まだ入るなら、そこを選ぶ
 * @returns {{ left: number, top: number, side: number }}
 */
export function placeMenu(size, { area, keep }, prefer) {
  const [foe] = keep;
  const slides = [
    { left: foe.left, top: foe.top },
    { left: foe.left + foe.width - size.width, top: foe.top + foe.height - size.height },
    ...keep.slice(1).flatMap((k) => [{ left: k.left - GAP - size.width, top: k.top - GAP - size.height }, { left: k.left + k.width + GAP, top: k.top + k.height + GAP }]),
  ];
  const spots = slides.flatMap(({ left, top }) => [
    { left: foe.left + foe.width + GAP, top },
    { left: foe.left - GAP - size.width, top },
    { left, top: foe.top + foe.height + GAP },
    { left, top: foe.top - GAP - size.height },
  ]).map((p, side) => {
    const at = {
      left: end(area.left + GAP, area.left + area.width - GAP - size.width, p.left),
      top: end(area.top + GAP, area.top + area.height - GAP - size.height, p.top),
    };
    return { ...at, side, hidden: keep.reduce((sum, k) => sum + overlap({ ...at, ...size }, k), 0) };
  });
  const best = spots.find((s) => s.side === prefer && s.hidden === 0) ?? spots.reduce((a, b) => (b.hidden < a.hidden ? b : a));
  return { left: best.left, top: best.top, side: best.side };
}

/**
 * 盤面と体の今の位置を、root の中の座標で測る。
 * @param {HTMLElement} root
 * @param {{ element: HTMLElement, cellRect: (cell: import("@kit/grid").Point) => Rect }} board
 * @param {readonly import("../core/body.js").Body[]} bodies 隠さない体。先頭のそばに出す
 * @returns {MenuSpace}
 */
export function menuSpace(root, board, bodies) {
  const inner = (/** @type {number} */ left, /** @type {number} */ top, /** @type {number} */ right, /** @type {number} */ bottom) => {
    const [a, b] = [pointIn(root, left, top), pointIn(root, right, bottom)];
    return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
  };
  const area = board.element.getBoundingClientRect();
  return {
    area: inner(area.left, area.top, area.right, area.bottom),
    keep: bodies.map((b) => { const r = board.cellRect(b), n = sizeOf(b); return inner(r.left, r.top, r.left + r.width * n, r.top + r.height * n); }),
  };
}
