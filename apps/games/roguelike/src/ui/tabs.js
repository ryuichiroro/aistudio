// 窓の中のタブ（GD 243 章）: 遊び方・図鑑・実績で同じ形にする。押すか、左右の移動キーで切り替える（端では止まる）。見た目は windows.css の .win-tabs と buttons.css の .btn-page。描画のみ。
import { createButton, setCurrent } from "./button.js";

/**
 * 移動キーを押したあとのタブ。左右でなければ null、端では今のまま。
 * @template {string | number} T
 * @param {readonly T[]} ids @param {T} now @param {import("@kit/grid").Dir} dir @returns {T | null}
 */
export function nextTab(ids, now, dir) {
  if (dir !== "e" && dir !== "w") return null;
  return ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(now) + (dir === "e" ? 1 : -1)))];
}

let made = 0;

/**
 * タブの列を作る。選んでいる印（見た目・aria-selected・Tab キーで止まる所）は、set でまとめて変える。
 * @template {string | number} T
 * @param {readonly { id: T, label: string }[]} items
 * @param {{ label: string, onPick: (id: T) => void, panel?: HTMLElement }} options label は読み上げの名前、panel は切り替わる中身
 * @returns {{ element: HTMLElement, buttons: Map<T, HTMLButtonElement>, set: (id: T) => void }} set は表示だけを変える（onPick は呼ばない）
 */
export function createTabs(items, { label, onPick, panel }) {
  const element = document.createElement("div");
  element.className = "win-tabs";
  element.setAttribute("role", "tablist");
  element.setAttribute("aria-label", label);
  const name = `tabs${++made}`;
  const buttons = new Map(items.map(({ id, label: text }) => {
    const b = createButton(text, () => onPick(id), { layout: "page", sound: "cursor" });
    b.id = `${name}-${id}`;
    b.setAttribute("role", "tab");
    return [id, b];
  }));
  element.append(...buttons.values());
  if (panel) panel.setAttribute("role", "tabpanel");
  return {
    element,
    buttons,
    set(id) {
      const moved = element.contains(document.activeElement);
      for (const [key, b] of buttons) {
        const on = key === id;
        setCurrent(b, on);
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (!on) continue;
        if (moved) b.focus({ preventScroll: true });
        panel?.setAttribute("aria-labelledby", b.id);
      }
    },
  };
}
