// 大きい地図の印を押したときの窓（GD 257 章）: 「ここへワープ」の確認か、飛べない理由。どの印を押したかの計算も置く。描画のみ。
import { mapSpots, mapWarpBlocked, spotName } from "../core/map-warp.js";
import { Z } from "../data/design.js";
import { MAP_SIGNS } from "../data/map-view.js";
import { MAP_WARP, MAP_WARP_TEXT as T } from "../data/map-warp.js";
import { createButton } from "./button.js";
import { createSpot } from "./menu-place.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 押した所にいちばん近い、行き先になる印。緑の輪の内側ならどこでもよく、小さい地図では、指の太さの分だけ離れていてもよい。
 * @param {GameState} state
 * @param {Point} at 地図の左上からの位置（画面の px）
 * @param {number} cellPx 地図の 1 マス（画面の px）
 * @param {boolean} touch 指で押したか
 * @returns {import("../core/map-warp.js").MapSpot | null} 近くになければ null
 */
export function pressedSpot(state, at, cellPx, touch) {
  const gap = (/** @type {Point} */ s) => Math.hypot((s.x + 0.5) * cellPx - at.x, (s.y + 0.5) * cellPx - at.y);
  const near = mapSpots(state).sort((a, b) => gap(a) - gap(b))[0];
  const reach = Math.max(touch ? MAP_WARP.touchPx : MAP_WARP.mousePx, MAP_SIGNS.warp.parts[0].size * cellPx) / 2;
  return near && gap(near) <= reach ? near : null;
}

/**
 * 窓を作る。
 * @param {{ onAnswer: (go: boolean) => void, space: () => import("./menu-place.js").WindowSpace | null }} handlers space は置いてよい範囲と、隠さない印
 * @returns {{ element: HTMLElement, update: (state: GameState, ask: Point | null) => void, place: () => void }} ask は押した印（なければ閉じる）
 */
export function createMapWarpDialog({ onAnswer, space }) {
  const win = createWindow("mapWarp", { fit: true, zIndex: Z.confirm });
  const spot = createSpot(win.element, space);
  const go = createButton(T.go, () => onAnswer(true), { kind: "decide", sound: "none" });
  const [cancel, back] = [T.cancel, T.back].map((label) => createButton(label, () => onAnswer(false), { kind: "cancel", sound: "none" }));
  let shown = "";
  return {
    element: win.element,
    place: () => { if (shown) spot(shown); },
    update(state, ask) {
      const target = ask && mapSpots(state).find((s) => s.x === ask.x && s.y === ask.y);
      const why = target ? mapWarpBlocked(state, target) : undefined;
      win.show(Boolean(target));
      const key = target ? JSON.stringify([target, why]) : "";
      if (target && key !== shown) {
        win.heading(why ? spotName(target) : `${spotName(target)}: ${T.ask}`, why || T.about);
        win.actions(why ? [back] : [go, cancel]);
      }
      shown = key;
      spot(key || null);
    },
  };
}
