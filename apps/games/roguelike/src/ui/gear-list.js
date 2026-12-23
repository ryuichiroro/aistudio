// ステータス画面の装備欄（GD 79 章）: 武器・防具・装飾の枠ごとに、絵・名前・レア度・効果と「外す」「渡す」のボタン。自分と仲間で同じ部品。描画のみ。
import { createButton } from "./button.js";
import { createSpriteCanvas } from "@kit/pixel";
import { GEAR_LIST, RARITY_COLORS, RARITY_NAMES, TEXT, THEME } from "../data/view.js";
import { EQUIP_SLOTS } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { ITEM_SPRITES } from "../data/sprites/index.js";
import { makePixelated } from "./sprite-cache.js";
import { itemSparkle, withSparkle } from "./sparkle.js";
import { setPhrases } from "./phrase.js";
import { section } from "./sheet-lines.js";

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
    return { slot, label, kind, name: rarity ? `${item.name}（${RARITY_NAMES[rarity]}）` : item.name, color: rarity ? RARITY_COLORS[rarity] : THEME.strong, detail: item.description };
  });
}

/**
 * 装備欄を作る。行のどこを押しても、その行の「外す」が目立つ（押しただけでは外さない。GD 228 章）。
 * @param {import("../core/equipment.js").Equipment} equipment
 * @param {(slot: EquipSlot) => void} onUnequip 「外す」を押した
 * @param {boolean} [across] 3 つを横に並べるか（名前と効果は、絵の下に幅いっぱいで出す。GD 235 章）
 * @param {(slot: EquipSlot) => void} [onHand] 隣の「渡す」を押した（省くと出さない。GD 244 章）
 * @returns {HTMLElement}
 */
export function createGearList(equipment, onUnequip, across = false, onHand) {
  const list = box(across ? { display: "grid", gridTemplateColumns: `repeat(${EQUIP_SLOTS.length}, minmax(0, 1fr))`, gap: "var(--space-xs)" } : { display: "flex", flexDirection: "column", gap: "var(--space-xs)" });
  const el = section(TEXT.sheetEquipTitle, list);
  if (!across) el.style.maxWidth = `${GEAR_LIST.maxWidth}px`;
  el.dataset.gear = "list";
  /** @type {HTMLButtonElement[]} */
  const buttons = [];
  for (const r of gearRows(equipment)) {
    const row = box({ display: "flex", flexWrap: across ? "wrap" : "nowrap", alignItems: "center", alignContent: "flex-start", gap: across ? "var(--space-xs) var(--space-md)" : "var(--space-md)", padding: "var(--space-xs) var(--space-md)", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px` });
    const body = box(across ? { flex: "1 0 100%", order: "1", minWidth: "0", maxWidth: "100%" } : { flex: "1", minWidth: "0" });
    const head = box({ display: "flex", flexWrap: "wrap", columnGap: "8px" });
    const label = text(r.label, { color: THEME.muted });
    const name = setPhrases(text("", { minWidth: "0", color: r.color, fontWeight: "bold" }), r.name);
    head.append(...(across && r.kind ? [name] : [label, name]));
    body.append(head);
    if (r.detail) body.append(setPhrases(text("", { display: "block", fontSize: "var(--text-xs)", color: THEME.success }), r.detail));
    if (across && !r.kind) row.append(body);
    else if (across) { Object.assign(label.style, { flex: "1", whiteSpace: "nowrap" }); row.append(icon(r.kind), label, body); }
    else row.append(icon(r.kind), body);
    if (r.kind) {
      const off = createButton(TEXT.unequipButton, () => onUnequip(r.slot));
      const both = onHand ? [off, createButton(TEXT.handButton, () => onHand(r.slot))] : [off];
      for (const b of both) Object.assign(b.style, { flex: "none", minWidth: GEAR_LIST.unequipHeight, minHeight: GEAR_LIST.unequipHeight, whiteSpace: "nowrap", ...(across ? { padding: "var(--space-xs) var(--space-md)" } : {}) }); // 横に 3 つ並ぶ狭い幅でも、枠の名前と 2 つのボタンを 1 行に収める
      buttons.push(off);
      row.append(...both);
      row.style.cursor = "pointer";
      row.addEventListener("click", () => { for (const b of buttons) emphasize(b, b === off); });
    }
    list.append(row);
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


/** 「外す」を目立たせるか、元に戻す @param {HTMLButtonElement} b @param {boolean} on */
function emphasize(b, on) {
  b.dataset.emphasis = String(on);
  b.className = `btn btn-${on ? "decide" : "normal"}`;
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
