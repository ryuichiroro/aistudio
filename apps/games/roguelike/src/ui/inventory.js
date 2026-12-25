// 持ち物欄（GD 17.1）: 見出しと複数列のグリッド（列数は幅に合わせる）を常に出す。I で選んだ状態（強調）。マスのクリックで onUse、乗せる / 長押しで説明。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { THEME, TEXT, SLOT_LABELS, LAYOUT, RARITY_COLORS, RARITY_NAMES } from "../data/view.js";
import { FOCUS_ROOM } from "../data/design.js";
import { INVENTORY_MAX } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { ITEM_SPRITES } from "../data/sprites/index.js";
import { countAt } from "../core/bag.js";
import { setKeyText } from "./key-text.js";
import { makePixelated } from "./sprite-cache.js";
import { phrases } from "./phrase.js";
import { itemSparkle, withSparkle } from "./sparkle.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/tooltip").Tooltip} Tooltip */

/**
 * 持ち物欄を作る。中身が変わったときだけ作り直す（作り直すときは出ている説明を消す）。
 * @param {Tooltip} tooltip
 * @param {(index: number, clientX: number, clientY: number, slot: HTMLElement) => void} onUse マスをクリックした（クリックした画面上の位置と、そのマス）
 * @param {() => HTMLElement | null} menu 開いている持ち物のメニュー。広い画面では、説明をその左に出して重ねない（GD 240 章）
 * @returns {{ element: HTMLElement, update: (state: GameState, selected: boolean, titled: boolean) => void }} titled は見出しを出すか（タブのときはタブが見出しになる）。見出しを出す広い画面では、説明を欄の左（盤面の端）に出して一覧を隠さない
 */
export function createInventory(tooltip, onUse, menu) {
  const element = document.createElement("div");
  const title = document.createElement("div");
  Object.assign(title.style, { color: THEME.muted, position: "sticky", top: "0", background: THEME.background, boxShadow: `0 -${FOCUS_ROOM} ${THEME.background}` }); // 影は、送った中身が見出しの上のすき間に出ないように
  const grid = document.createElement("div");
  Object.assign(grid.style, {
    display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${LAYOUT.slotMinWidth}px, 1fr))`, gap: LAYOUT.slotGap, marginTop: "2px", outlineOffset: "-1px",
  });
  element.append(title, grid);
  let shown = "-", wide = false;
  const leftOf = () => (wide ? menu() ?? element : null);

  return {
    element,
    update(state, selected, titled) {
      wide = titled;
      title.style.display = titled ? "block" : "none";
      setKeyText(title, TEXT.inventoryTitle(state.inventory.length, INVENTORY_MAX));
      title.style.color = selected ? THEME.accent : THEME.muted;
      grid.style.outline = selected ? `1px solid ${THEME.accent}` : "none";
      const key = state.inventory.map((kind, i) => `${kind}:${countAt(state, i)}`).join(",");
      if (key === shown) return;
      shown = key;
      tooltip.hide();
      if (state.inventory.length === 0) {
        const empty = document.createElement("div");
        empty.textContent = TEXT.inventoryEmpty;
        grid.replaceChildren(empty);
        return;
      }
      grid.replaceChildren(...state.inventory.map((kind, i) => slot(kind, i, countAt(state, i), tooltip, onUse, leftOf)));
    },
  };
}

/**
 * 持ち物の 1 マス: 番号・絵・名前・個数（2 つ以上のとき。名前が長くても隠れない）。
 * @param {string} kind
 * @param {number} index
 * @param {number} count
 * @param {Tooltip} tooltip
 * @param {(index: number, clientX: number, clientY: number, slot: HTMLElement) => void} onUse
 * @param {() => HTMLElement | null} leftOf 説明を左に出して隠さない要素
 * @returns {HTMLElement}
 */
function slot(kind, index, count, tooltip, onUse, leftOf) {
  const item = itemById(kind);
  const el = document.createElement("div");
  el.dataset.slot = String(index);
  el.dataset.choiceSound = "open";
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.className = "tap";
  Object.assign(el.style, {
    display: "flex", alignItems: "center", gap: "4px", padding: LAYOUT.slotPadding, minWidth: "0", cursor: "pointer",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const sprite = ITEM_SPRITES[kind];
  const icon = createSpriteCanvas(sprite.rows, sprite.palette, LAYOUT.iconScale);
  makePixelated(icon);
  icon.style.flex = "none";
  const label = document.createElement("span");
  Object.assign(label.style, { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: THEME.strong, fontWeight: "bold" });
  setKeyText(label, TEXT.inventoryItem(SLOT_LABELS[index], item.name));
  if (item.rarity) label.style.color = RARITY_COLORS[item.rarity];
  el.append(withSparkle(icon, itemSparkle(item.rarity)), label);
  if (count > 1) {
    const number = document.createElement("span");
    number.textContent = TEXT.inventoryCount(count);
    Object.assign(number.style, { flex: "none", marginLeft: "auto", color: THEME.accent, fontWeight: "bold" });
    el.append(number);
  }
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.detail) { el.blur(); onUse(index, e.clientX, e.clientY, el); return; } // マウスで押したマスを選んだままにすると、次の Enter や Space でまた開く（GD 213 章）
    const at = el.getBoundingClientRect();
    onUse(index, at.left + at.width / 2, at.bottom, el);
  });
  tooltip.attach(el, () => phrases(TEXT.itemTooltip(item.rarity ? `${item.name}（${RARITY_NAMES[item.rarity]}）` : item.name, item.description)), { leftOf, keepWords: true });
  return el;
}
