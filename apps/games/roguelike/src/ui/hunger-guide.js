// 満腹度が初めて 50% を切ったときの案内の窓（GD 236 章）。描画のみ。
import { Z } from "../data/design.js";
import { HUNGER_GUIDE as G, HUNGER_GUIDE_TEXT as T } from "../data/hunger-mind.js";
import { THEME } from "../data/view.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";
import { createSpot } from "./menu-place.js";
import { createWindow } from "./window.js";

/** @typedef {import("../input/hunger.js").HungerGuide} HungerGuide */

/** 窓に出す文 @param {HungerGuide} guide @returns {string[]} */
export const hungerGuideLines = ({ food }) => [T.body, T.empty, food ? T.food(food.name, food.amount) : T.noFood];

/**
 * 窓を作る。
 * @param {(open: boolean) => void} onClose open は続けて持ち物を開くか
 * @param {() => import("./menu-place.js").WindowSpace | null} [space] スマホで、置いてよい範囲と隠さない所（GD 246 章）。null なら真ん中の上寄り
 * @returns {{ element: HTMLElement, update: (guide: HungerGuide | null) => void, place: () => void }}
 */
export function createHungerGuideDialog(onClose, space = () => null) {
  const win = createWindow("hunger", { fit: true, line: "alert", dim: true, zIndex: Z.window });
  const { element } = win;
  element.className += " win-high";
  win.heading(T.title);
  element.setAttribute("role", "alertdialog");
  element.setAttribute("aria-label", T.title);
  element.addEventListener("keydown", (e) => { // Tab で選んだボタンは、Enter とスペースでそのまま押せる（遊びのキーとして受けない）
    if ((e.key === "Enter" || e.key === " ") && e.target instanceof HTMLButtonElement) e.stopPropagation();
  });
  /** @type {HungerGuide | null} */
  let shown = null;
  const spot = createSpot(element, space);
  const place = () => spot(shown && JSON.stringify(shown));
  return {
    element,
    place,
    update(guide) {
      if (guide === shown) return;
      shown = guide;
      win.show(guide !== null);
      if (!guide) { place(); return; }
      const lines = hungerGuideLines(guide).map((line, i) => {
        const el = document.createElement("div");
        setKeyText(el, line);
        Object.assign(el.style, { lineHeight: "1.55", overflowWrap: "anywhere", color: i === 2 && guide.food ? THEME.accent : THEME.text });
        return el;
      });
      // 音は、閉じられたかどうかで main.js が決める
      win.actions(guide.food ? [createButton(T.open, () => onClose(true), { kind: "decide", sound: "none" }), createButton(T.later, () => onClose(false), { kind: "cancel", sound: "none" })] : [createButton(T.ok, () => onClose(false), { kind: "decide", sound: "none" })]);
      for (const b of win.foot.querySelectorAll("button")) Object.assign(b.style, { flex: "1 1 auto", minHeight: `${G.buttonPx}px` });
      win.body.replaceChildren(...lines);
      place();
    },
  };
}
