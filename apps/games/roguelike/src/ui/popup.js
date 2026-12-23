// 小さなメニュー（GD 17.2）: 自分のクリック（足踏み・スキル・足元・ステータス）と持ち物のクリック（使う・装備する・投げる・置く）。描画と入力の受け取りのみ。
import { createButton, setLine } from "./button.js";
import { Z } from "../data/design.js";
import { THEME, MENU_WIDTH } from "../data/view.js";
import { createGlow } from "./glow.js";
import { placeMenu } from "./menu-place.js";

/** tip は説明（乗せる・長押し。選べない項目でも見られる）、glow は光らせるか @typedef {{ label: string, onClick: () => void, disabled?: boolean, tip?: string, glow?: boolean, sound?: import("../data/sound.js").SelectionSound }} PopupItem */

/** 持ち物のメニューを出す所: space は置いてよい範囲と隠さないマス、leftOf は項目の説明を左に出して隠さない要素（スマホは null で、メニューの横か上下） @typedef {{ space: import("./menu-place.js").MenuSpace, leftOf: HTMLElement | null }} PopupPlace */

/**
 * 盤面の上に重ねるメニューを作る。中のクリックは外へ伝えない（外のクリックで閉じる処理と分ける）。項目を選ぶと閉じてから onClick。
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @returns {{ element: HTMLElement, open: (title: string, items: PopupItem[], left: number, top: number, from?: PopupPlace | null) => void, close: () => void, isOpen: () => boolean, itemMenu: () => HTMLElement | null }} itemMenu は持ち物のメニューが開いていれば、その要素
 * open の left・top は置く要素の中の位置（右端・下端からはみ出さないように寄せる）。from があれば、代わりに placeMenu で場所を決める（持ち物。GD 240 章）
 */
export function createPopupMenu(tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", display: "none", flexDirection: "column", gap: "4px", padding: "6px 8px", zIndex: Z.popup,
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`, width: "max-content", minWidth: `${MENU_WIDTH}px`, maxWidth: "calc(100% - 8px)", boxSizing: "border-box",
  });
  element.dataset.menu = "popup";
  element.addEventListener("click", (e) => e.stopPropagation());
  let open = false, ofItem = false;
  const close = () => { if (open) tooltip.hide(); open = false; element.style.display = "none"; };
  return {
    element,
    open(title, items, left, top, from = null) {
      tooltip.hide(); // 押したものの説明が、メニューに重ならないように
      const head = document.createElement("div");
      head.textContent = title;
      Object.assign(head.style, { color: THEME.accent, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "0", minWidth: "100%" }); // 長い名前でメニューを広げない
      element.replaceChildren(head, ...items.map((item) => {
        const b = createButton(item.label, () => { close(); item.onClick(); }, { layout: "row", disabled: item.disabled, sound: item.sound });
        b.style.whiteSpace = "nowrap"; // どの項目も 1 行で同じ高さ
        const tip = item.tip;
        if (tip) tooltip.attach(b, () => tip, from?.leftOf ? { leftOf: () => element } : { beside: element });
        if (item.glow) { setLine(b, THEME.accent); createGlow(b)(true); }
        return b;
      }));
      open = true;
      ofItem = from !== null;
      element.style.display = "flex";
      if (from) {
        const p = placeMenu({ width: element.offsetWidth, height: element.offsetHeight }, from.space);
        Object.assign(element.style, { left: `${p.left}px`, top: `${p.top}px` });
        return;
      }
      const parent = element.offsetParent ?? document.documentElement;
      const maxLeft = Math.max(0, parent.clientWidth - element.offsetWidth - 4);
      const maxTop = Math.max(0, parent.clientHeight - element.offsetHeight - 4);
      element.style.left = `${Math.min(left, maxLeft)}px`;
      element.style.top = `${Math.min(top, maxTop)}px`;
    },
    close,
    isOpen: () => open,
    itemMenu: () => (open && ofItem ? element : null),
  };
}
