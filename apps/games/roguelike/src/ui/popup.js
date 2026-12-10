// 小さなメニュー（GD 17.2）: 自分のクリック（足踏み・足元を拾う・ステータス）と持ち物のクリック（使う・装備する・投げる・置く）。描画と入力の受け取りのみ。
import { THEME, MENU_WIDTH } from "../data/view.js";

/** @typedef {{ label: string, onClick: () => void, disabled?: boolean }} PopupItem */

/**
 * 盤面の上に重ねるメニューを作る。中のクリックは外へ伝えない（外のクリックで閉じる処理と分ける）。項目を選ぶと閉じてから onClick。
 * @returns {{ element: HTMLElement, open: (title: string, items: PopupItem[], left: number, top: number) => void, close: () => void, isOpen: () => boolean }}
 * open の left・top は置く要素の中の位置（右端・下端からはみ出さないように寄せる）
 */
export function createPopupMenu() {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", display: "none", flexDirection: "column", gap: "4px", padding: "6px 8px", zIndex: "2",
    background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`, width: `${MENU_WIDTH}px`, boxSizing: "border-box",
  });
  element.dataset.menu = "popup";
  element.addEventListener("click", (e) => e.stopPropagation());
  let open = false;
  const close = () => { open = false; element.style.display = "none"; };
  return {
    element,
    open(title, items, left, top) {
      const head = document.createElement("div");
      head.textContent = title;
      Object.assign(head.style, { color: THEME.accent, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
      element.replaceChildren(head, ...items.map((item) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = item.label;
        b.disabled = item.disabled ?? false;
        Object.assign(b.style, {
          font: "inherit", textAlign: "left", color: b.disabled ? THEME.muted : THEME.text, background: "transparent",
          border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "6px 8px", minHeight: "36px",
          cursor: b.disabled ? "not-allowed" : "pointer", touchAction: "manipulation",
        });
        b.addEventListener("click", () => { if (!b.disabled) { close(); item.onClick(); } });
        return b;
      }));
      open = true;
      element.style.display = "flex";
      const parent = element.offsetParent ?? document.documentElement;
      const maxLeft = Math.max(0, parent.clientWidth - MENU_WIDTH - 4);
      const maxTop = Math.max(0, parent.clientHeight - element.offsetHeight - 4);
      element.style.left = `${Math.min(left, maxLeft)}px`;
      element.style.top = `${Math.min(top, maxTop)}px`;
    },
    close,
    isOpen: () => open,
  };
}
