// 冒険中の勧誘とクリア後のストックで使う比較・入れ替え部品。
import { CARD_TEXT, DECIDE_COLORS, MONSTER_CARD } from "../data/monster-card.js";
import { THEME } from "../data/view.js";
import { withoutBuff } from "./card-model.js";
import { setKeyText } from "./key-text.js";
import { createMonsterCard } from "./monster-card.js";

/** @typedef {import("../core/monster.js").Ally} Ally */

/** @param {string} label @param {() => void} onClick @returns {HTMLButtonElement} */
export function overlayButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  setKeyText(button, label);
  Object.assign(button.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", cursor: "pointer",
  });
  button.addEventListener("click", onClick);
  return button;
}

/**
 * カードの中の決定ボタン（金色の塗り）。強調は index.html の .decide-button。
 * @param {string} label @param {() => void} onClick
 * @param {{ selected?: boolean, disabled?: boolean }} [options] selected は選択中の見た目（省くと、選ぶ・外すの切り替えではない）
 * @returns {HTMLButtonElement}
 */
export function decideButton(label, onClick, { selected, disabled = false } = {}) {
  const button = overlayButton(label, onClick);
  button.className = "decide-button";
  Object.assign(button.style, { background: "", color: "", border: "" }); // 色は CSS に任せる（直書きが残ると hover が効かない）
  for (const [name, color] of Object.entries(DECIDE_COLORS)) button.style.setProperty(name, color);
  if (selected !== undefined) button.setAttribute("aria-pressed", String(selected));
  if (disabled) button.setAttribute("aria-disabled", "true");
  return button;
}

/**
 * 迎えたい仲間と入れ替え候補を並べる。幅が足りないときは上下に並ぶ。
 * @param {Ally} fresh @param {readonly Ally[]} allies
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @param {{ decline: () => void, choose: (id: number) => void, skipLabel?: string, chooseLabel?: string, under?: readonly string[] }} actions under は迎えたい仲間の名前の下に出す行
 * @returns {HTMLElement}
 */
export function createAllyCompare(fresh, allies, tooltip, actions) {
  const cards = document.createElement("div");
  const size = MONSTER_CARD.compact;
  Object.assign(cards.style, { display: "flex", gap: "6px", flexWrap: "wrap", fontSize: size.font });
  const decline = overlayButton(actions.skipLabel ?? CARD_TEXT.giveUp, actions.decline);
  decline.dataset.choiceSound = "cancel";
  const main = createMonsterCard(fresh, tooltip, { big: true, compact: true, heading: CARD_TEXT.fresh, under: actions.under,
    action: decline });
  main.style.flex = `1 1 ${size.freshMin}px`;
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridAutoRows: "1fr", gap: "5px", flex: `2 1 ${size.listMin}px`, minWidth: "0" });
  list.append(...allies.map((ally) => createMonsterCard(withoutBuff(ally), tooltip, {
    rival: fresh, compact: true, action: decideButton(actions.chooseLabel ?? CARD_TEXT.pick, () => actions.choose(ally.id)),
  })));
  cards.append(main, list);
  return cards;
}
