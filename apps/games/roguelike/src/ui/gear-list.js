// ステータス画面の装備欄（GD 79 章）: 武器・防具・装飾の枠ごとに、絵・名前・レア度・効果と「外す」ボタン。自分と仲間で同じ部品。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { GEAR_LIST, RARITY_COLORS, RARITY_NAMES, TEXT, THEME } from "../data/view.js";
import { EQUIP_SLOTS } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { ITEM_SPRITES } from "../data/sprites/index.js";
import { makePixelated } from "./sprite-cache.js";
import { itemSparkle, withSparkle } from "./sparkle.js";

/** @typedef {import("../core/equipment.js").EquipSlot} EquipSlot */
/** @typedef {{ slot: EquipSlot, label: string, kind: string | null, name: string, color: string, detail: string }} GearRow 枠 1 つ分。何も着けていなければ kind は null */

/**
 * 装備欄の中身（枠の順に必ず 3 行）。DOM を使わない。
 * @param {import("../core/equipment.js").Equipment} equipment
 * @returns {GearRow[]}
 */
export function gearRows(equipment) {
  return EQUIP_SLOTS.map((slot) => {
    const kind = equipment[slot];
    const label = TEXT.equipSlots[slot];
    if (!kind) return { slot, label, kind: null, name: TEXT.equipNone, color: THEME.muted, detail: "" };
    const item = itemById(kind);
    const rarity = item.rarity;
    return { slot, label, kind, name: rarity ? `${item.name}（${RARITY_NAMES[rarity]}）` : item.name, color: rarity ? RARITY_COLORS[rarity] : THEME.text, detail: item.description };
  });
}

/**
 * 装備欄を作る。行のどこを押しても、その行の「外す」が目立つ（押しただけでは外さない。GD 228 章）。
 * @param {import("../core/equipment.js").Equipment} equipment
 * @param {(slot: EquipSlot) => void} onUnequip 「外す」を押した
 * @returns {HTMLElement}
 */
export function createGearList(equipment, onUnequip) {
  const el = box({ display: "flex", flexDirection: "column", gap: "4px", maxWidth: `${GEAR_LIST.maxWidth}px` });
  el.dataset.gear = "list";
  el.append(text(TEXT.sheetEquipTitle, { color: THEME.muted }));
  /** @type {HTMLButtonElement[]} */
  const buttons = [];
  for (const r of gearRows(equipment)) {
    const row = box({ display: "flex", alignItems: "center", gap: "8px", padding: "4px 8px", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px` });
    const body = box({ flex: "1", minWidth: "0" });
    const head = box({ display: "flex", flexWrap: "wrap", columnGap: "8px" });
    head.append(text(r.label, { color: THEME.muted }), text(r.name, { color: r.color }));
    body.append(head);
    if (r.detail) body.append(text(r.detail, { display: "block", fontSize: "0.85em" }));
    row.append(icon(r.kind), body);
    if (r.kind) {
      const off = unequipButton(() => onUnequip(r.slot));
      buttons.push(off);
      row.append(off);
      row.style.cursor = "pointer";
      row.addEventListener("click", () => { for (const b of buttons) emphasize(b, b === off); });
    }
    el.append(row);
  }
  return el;
}

/** @param {string | null} kind @returns {HTMLElement} 装備の絵（なければ同じ大きさの空き） */
function icon(kind) {
  const size = `${GEAR_LIST.iconScale * 16}px`;
  if (!kind) return box({ width: size, height: size, flex: "none" });
  const sprite = ITEM_SPRITES[kind];
  const canvas = createSpriteCanvas(sprite.rows, sprite.palette, GEAR_LIST.iconScale);
  makePixelated(canvas);
  canvas.style.flex = "none";
  return withSparkle(canvas, itemSparkle(itemById(kind).rarity));
}

/** @param {() => void} onClick @returns {HTMLButtonElement} */
function unequipButton(onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = TEXT.unequipButton;
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, padding: "0 10px", minHeight: GEAR_LIST.unequipHeight, flex: "none", cursor: "pointer", touchAction: "manipulation",
  });
  b.addEventListener("click", onClick);
  return b;
}

/** 「外す」を目立たせるか、元に戻す @param {HTMLButtonElement} b @param {boolean} on */
function emphasize(b, on) {
  b.dataset.emphasis = String(on);
  Object.assign(b.style, { color: on ? THEME.background : THEME.text, background: on ? THEME.accent : "transparent", borderColor: on ? THEME.accent : THEME.border });
}

/** @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function box(style) {
  const el = document.createElement("div");
  Object.assign(el.style, style);
  return el;
}

/** @param {string} content @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function text(content, style) {
  const el = document.createElement("span");
  el.textContent = content;
  Object.assign(el.style, style);
  return el;
}
