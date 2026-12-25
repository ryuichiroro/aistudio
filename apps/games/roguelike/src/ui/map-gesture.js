// 大きい地図の操作（GD 61 章）: スクロールと二本指で拡大、マウスのドラッグと 1 本指で動かす。なぞった・つまんだあとの click を、押した扱いにしないための印も持つ。
import { MAP_VIEW } from "../data/map-view.js";

/** @typedef {import("@kit/grid").Point} Point */

/** @param {{ clientX: number, clientY: number }} e @returns {Point} */
const pointOf = (e) => ({ x: e.clientX, y: e.clientY });

/** スクロールの量から、拡大率に掛ける数を決める @param {Pick<WheelEvent, "deltaY" | "deltaMode">} e */
function wheelRatio({ deltaY, deltaMode }) {
  const { notchPx, linePx, rate } = MAP_VIEW.wheel;
  const px = deltaMode === 0 ? deltaY : deltaMode === 1 ? deltaY * linePx : Math.sign(deltaY) * notchPx;
  return rate ** (-Math.max(-notchPx, Math.min(notchPx, px)) / notchPx);
}

/**
 * 操作を受ける。位置はすべて画面の px。
 * @param {HTMLElement} area 地図の後ろの幕まで含む全体（指が地図の外にはみ出しても、二本指で拡大できる）。ページの拡大とスクロールは止める
 * @param {HTMLElement} frame 地図
 * @param {{ locked: () => boolean, zoomFrom: (at: Point) => (ratio: number, to: Point) => void, panFrom: () => (dx: number, dy: number) => void }} handlers
 *   locked の間は動かさない。zoomFrom は at の下の地図の位置を覚え、返す関数で「今の ratio 倍にして、その位置を to に置く」。panFrom は今の見え方を覚え、返す関数で動かす
 * @returns {{ moved: () => boolean, reset: () => void }} moved は、今の操作が押しただけではないか。reset は途中の操作をやめる
 */
export function bindMapGesture(area, frame, { locked, zoomFrom, panFrom }) {
  /** 触れている指（マウスは 1 つ） @type {Map<number, Point>} */
  const points = new Map();
  let moved = false, inside = false;
  /** 今の動かし方の始まり @type {Point} */
  let from = { x: 0, y: 0 };
  /** @type {((dx: number, dy: number) => void) | null} */
  let pan = null;
  /** @type {{ zoom: (ratio: number, to: Point) => void, gap: number } | null} */
  let pinch = null;

  const pair = () => {
    const [a, b] = [...points.values()];
    return { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  /** 指の数が変わるたびに、そこから始め直す（離した指の分だけ地図が飛ばないように） */
  const restart = () => {
    pan = pinch = null;
    if (points.size >= 2) {
      const { middle, gap } = pair();
      pinch = { zoom: zoomFrom(middle), gap };
      moved = true;
    } else if (points.size === 1) {
      [from] = points.values();
      if (moved) pan = panFrom();
    }
  };
  const reset = () => { points.clear(); pan = pinch = null; moved = inside = false; };

  area.style.touchAction = "none";
  area.addEventListener("pointerdown", (e) => {
    if (e.isPrimary) reset(); // 離したことが届かなかった指が残っていても、ここで消える
    if (locked() || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (points.size === 0) inside = frame.contains(/** @type {Node} */ (e.target));
    points.set(e.pointerId, pointOf(e));
    restart();
  });
  area.addEventListener("pointermove", (e) => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, pointOf(e));
    if (pinch) {
      const { middle, gap } = pair();
      pinch.zoom(gap / pinch.gap, middle);
      return;
    }
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (pan) { pan(dx, dy); return; }
    if (!inside || Math.hypot(dx, dy) <= (e.pointerType === "mouse" ? MAP_VIEW.dragPx : MAP_VIEW.touchDragPx)) return; // 手ぶれ
    moved = true;
    if (e.pointerType === "mouse") frame.setPointerCapture(e.pointerId); // 地図の外で離しても、外を押して閉じた扱いにしない
    restart();
  });
  for (const type of /** @type {const} */ (["pointerup", "pointercancel"])) area.addEventListener(type, (e) => { if (points.delete(e.pointerId)) restart(); });
  area.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (!locked() && frame.contains(/** @type {Node} */ (e.target))) zoomFrom(pointOf(e))(wheelRatio(e), pointOf(e));
  }, { passive: false });
  area.addEventListener("gesturestart", (e) => e.preventDefault()); // Safari のページの拡大
  return { moved: () => moved, reset };
}
