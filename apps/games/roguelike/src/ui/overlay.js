// 盤面の上に重ねる画面（GD 10・11 章）: ステータス（自分 / 仲間で同じ部品）、お別れの確認、入れ替えの比較と確認。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { allyFromOffer } from "../core/allies.js";
import { monsterName } from "../core/monster.js";
import { itemById } from "../data/items.js";
import { EQUIP_SLOTS } from "../data/rules.js";
import { setKeyText } from "./key-text.js";
import { allySheet, compareSheet, playerSheet } from "./sheet-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./sheet-text.js").Sheet} Sheet */
/**
 * 重ねる画面の開閉（state には入れない）。sheet はステータス画面（confirming はお別れの確認中）、compare は入れ替えの比較画面（pick は別れる仲間を選んで確認中）。
 * equipPick は装備する相手を選んでいる持ち物の位置。
 * @typedef {{ sheet: { target: "player" | number, confirming: boolean } | null, compare: { pick: number | null } | null, equipPick: number | null }} OverlayView
 */
/**
 * 重ねる画面での操作。main.js が view を変えるか、action にして dispatch する。
 * @typedef {{ type: "openSheet", target: "player" | number }
 *   | { type: "back" }
 *   | { type: "askFarewell" }
 *   | { type: "farewell" }
 *   | { type: "pick", id: number }
 *   | { type: "replace" }
 *   | { type: "equipTo", target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("../core/equipment.js").EquipSlot }
 *   | { type: "toggleSkills" }} UiCommand toggleSkills は開いている仲間の「スキルを使う」を切り替える
 */

/**
 * 重ねる画面を作る。中のクリックは外へ伝えない。
 * @param {(cmd: UiCommand) => void} onUi
 * @returns {{ element: HTMLElement, update: (state: GameState, view: OverlayView) => void }}
 */
export function createOverlay(onUi) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "12px 14px", width: "max-content", maxWidth: "min(94vw, 640px)", maxHeight: "86dvh",
    overflowY: "auto", boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "overlay";
  element.addEventListener("click", (e) => e.stopPropagation());

  /**
   * @param {string} title
   * @param {HTMLElement[]} body
   * @param {[string, UiCommand][]} buttons
   */
  const show = (title, body, buttons) => {
    const head = document.createElement("div");
    Object.assign(head.style, { color: THEME.accent, whiteSpace: "pre-wrap", fontSize: "1.1em" });
    head.textContent = title;
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" });
    row.append(...buttons.map(([label, cmd]) => button(label, () => onUi(cmd))));
    element.replaceChildren(head, ...body, row);
    element.style.display = "flex";
  };

  return {
    element,
    update(state, view) {
      const playing = state.status === "playing";
      if (playing && view.compare && state.offer) {
        const fresh = allyFromOffer(state, state.offer);
        const pick = state.allies.find((a) => a.id === view.compare?.pick);
        if (pick) { show(TEXT.replaceConfirm(monsterName(pick), monsterName(fresh)), [], [[TEXT.replaceYes, { type: "replace" }], [TEXT.cancel, { type: "back" }]]); return; }
        const cards = document.createElement("div");
        Object.assign(cards.style, { display: "flex", gap: "8px", flexWrap: "wrap" });
        cards.append(card(compareSheet(fresh), TEXT.compareNew, null), ...state.allies.map((a) => card(compareSheet(a), "", button(TEXT.comparePick, () => onUi({ type: "pick", id: a.id })))));
        show(TEXT.compareTitle, [cards], [[TEXT.cancel, { type: "back" }]]);
        return;
      }
      const pickIndex = playing ? view.equipPick : null;
      const picked = pickIndex !== null ? state.inventory[pickIndex] : undefined;
      if (picked !== undefined) {
        /** @type {[string, UiCommand][]} */
        const who = [[TEXT.equipSelf, { type: "equipTo", target: "player" }], ...state.allies.map((a) => /** @type {[string, UiCommand]} */ ([monsterName(a), { type: "equipTo", target: a.id }]))];
        show(TEXT.equipWho(itemById(picked).name), [], [...who, [TEXT.cancel, { type: "back" }]]);
        return;
      }
      const target = playing ? view.sheet?.target : undefined;
      const ally = typeof target === "number" ? state.allies.find((a) => a.id === target) : undefined;
      if (target === "player") {
        const sheet = playerSheet(state);
        show(sheet.title, [lines(sheet.lines)], [...unequipButtons(state.player.equipment, "player"), [TEXT.sheetClose, { type: "back" }]]);
      } else if (ally && view.sheet?.confirming) {
        show(TEXT.farewellConfirm(monsterName(ally)), [], [[TEXT.farewellYes, { type: "farewell" }], [TEXT.cancel, { type: "back" }]]);
      } else if (ally) {
        const sheet = allySheet(ally);
        /** @type {[string, UiCommand][]} */
        const buttons = state.offer ? [] : [[TEXT.sheetFarewell, { type: "askFarewell" }]];
        buttons.unshift([TEXT.skillToggle(ally.useSkills), { type: "toggleSkills" }]);
        show(sheet.title, [lines(sheet.lines)], [...unequipButtons(ally.equipment, ally.id), ...buttons, [TEXT.sheetClose, { type: "back" }]]);
      } else {
        element.style.display = "none";
      }
    },
  };
}

/**
 * 着けている装備ごとの「外す」ボタン。
 * @param {import("../core/equipment.js").Equipment} equipment
 * @param {"player" | number} target
 * @returns {[string, UiCommand][]}
 */
function unequipButtons(equipment, target) {
  return EQUIP_SLOTS.flatMap((slot) => {
    const kind = equipment[slot];
    return kind ? [/** @type {[string, UiCommand]} */ ([TEXT.unequipButton(TEXT.equipSlots[slot], itemById(kind).name), { type: "unequip", target, slot }])] : [];
  });
}

/**
 * @param {string[]} text
 * @returns {HTMLElement}
 */
function lines(text) {
  const el = document.createElement("div");
  el.style.whiteSpace = "pre-wrap";
  el.textContent = text.join("\n");
  return el;
}

/**
 * 比較画面の 1 体分。
 * @param {Sheet} sheet
 * @param {string} badge 見出しの上に出す印（なければ空）
 * @param {HTMLElement | null} action
 * @returns {HTMLElement}
 */
function card(sheet, badge, action) {
  const el = document.createElement("div");
  Object.assign(el.style, {
    display: "flex", flexDirection: "column", gap: "4px", padding: "6px 8px", flex: "1 1 140px",
    border: `1px solid ${badge ? THEME.accent : THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const mark = document.createElement("div");
  mark.style.color = THEME.accent;
  mark.textContent = badge;
  const title = document.createElement("div");
  title.textContent = sheet.title;
  el.append(mark, title, lines(sheet.lines));
  if (action) el.append(action);
  return el;
}

/**
 * @param {string} label
 * @param {() => void} onClick
 * @returns {HTMLButtonElement}
 */
function button(label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  setKeyText(b, label);
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", cursor: "pointer",
  });
  b.addEventListener("click", onClick);
  return b;
}
