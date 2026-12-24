// 冒険中に Esc で開くメニュー（GD 198 章）。閉じるボタンは先頭の「冒険に戻る」。描画のみ。操作は input/pause.js。
import { Z } from "../data/design.js";
import { PAUSE_ITEMS, PAUSE_TEXT } from "../data/pause.js";
import { createButton, setCurrent } from "./button.js";
import { createWindow } from "./window.js";

/**
 * 画面を暗くして、中央に項目を縦に並べる。上に設定などを重ねている間は隠す。
 * @param {{ onChoose: (index: number) => void }} handlers
 * @returns {{ element: HTMLElement, update: (view: Pick<import("./render.js").ViewState, "pause" | "soundOpen" | "dexOpen" | "titleMenu" | "help" | "naming">) => void }}
 */
export function createPauseMenu(handlers) {
  const element = document.createElement("div");
  element.className = "win-backdrop";
  Object.assign(element.style, { display: "none", zIndex: Z.confirm });
  element.dataset.backdrop = ""; // 枠の外を押すと閉じる（input/outside.js）
  element.addEventListener("click", (e) => e.stopPropagation());
  const win = createWindow("pause", { tag: "section" });
  win.show(true); // 開閉は幕ごと
  win.element.setAttribute("role", "dialog");
  win.element.setAttribute("aria-label", PAUSE_TEXT.title);
  win.heading(PAUSE_TEXT.title, PAUSE_TEXT.hint);
  const buttons = PAUSE_ITEMS.map((item, i) => {
    const b = createButton(item.label, () => handlers.onChoose(i));
    b.style.flex = "none";
    return b;
  });
  win.body.append(...buttons);
  element.append(win.element);
  return {
    element,
    update(view) {
      element.style.display = view.pause !== null && !view.soundOpen && !view.dexOpen && !view.titleMenu && view.help === null && !view.naming ? "flex" : "none";
      buttons.forEach((b, i) => setCurrent(b, i === view.pause));
    },
  };
}
