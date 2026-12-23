// 階段の確認（GD 13 章・4.1）: 階段に乗った直後に「進む / とどまる」を盤面の上に出す。封印中はそう知らせ、進むを出さない。描画のみ。
import { Z } from "../data/design.js";
import { TEXT } from "../data/view.js";
import { createButton } from "./button.js";
import { stairsSealed } from "../core/units.js";
import { createSpot } from "./menu-place.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 階段の確認を作る。state.stairsPrompt のときだけ出す。
 * @param {{ onDescend: () => void, onStay: () => void, space: () => import("./menu-place.js").WindowSpace | null }} handlers space は置いてよい範囲と隠さない所
 * @returns {{ element: HTMLElement, update: (state: GameState) => void, place: () => void }} place は表示領域が変わったときに置き直す
 */
export function createStairsDialog(handlers) {
  const win = createWindow("stairs", { fit: true, zIndex: Z.window });
  const spot = createSpot(win.element, handlers.space);
  const go = createButton(TEXT.stairsGo, handlers.onDescend, { kind: "decide" });
  const stay = createButton(TEXT.stairsStay, handlers.onStay, { kind: "cancel", sound: "cancel" });
  let shown = "";
  return {
    element: win.element,
    place: () => { if (shown) spot(shown); },
    update(state) {
      const open = state.status === "playing" && Boolean(state.stairsPrompt);
      win.show(open);
      const key = !open ? "" : stairsSealed(state) ? "sealed" : "open";
      if (key !== shown && open) {
        win.heading(key === "sealed" ? TEXT.stairsSealedTitle : TEXT.stairsTitle);
        win.actions(key === "sealed" ? [stay] : [go, stay]);
      }
      shown = key;
      spot(key || null);
    },
  };
}
