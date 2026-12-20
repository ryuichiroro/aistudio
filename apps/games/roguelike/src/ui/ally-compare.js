// 冒険中の勧誘とクリア後のストックで使う比較・入れ替え部品。
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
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
 * 迎えたい仲間と入れ替え候補を並べる。幅が足りないときは上下に並ぶ。
 * @param {Ally} fresh @param {readonly Ally[]} allies
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @param {{ decline: () => void, choose: (id: number) => void, skipLabel?: string, chooseLabel?: string }} actions
 * @returns {HTMLElement}
 */
export function createAllyCompare(fresh, allies, tooltip, actions) {
  const cards = document.createElement("div");
  const size = MONSTER_CARD.compact;
  Object.assign(cards.style, { display: "flex", gap: "6px", flexWrap: "wrap", fontSize: size.font });
  const decline = overlayButton(actions.skipLabel ?? CARD_TEXT.giveUp, actions.decline);
  decline.dataset.choiceSound = "cancel";
  const main = createMonsterCard(fresh, tooltip, { big: true, compact: true, heading: CARD_TEXT.fresh,
    action: decline });
  main.style.flex = `1 1 ${size.freshMin}px`;
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridAutoRows: "1fr", gap: "5px", flex: `2 1 ${size.listMin}px`, minWidth: "0" });
  list.append(...allies.map((ally) => createMonsterCard(withoutBuff(ally), tooltip, {
    rival: fresh, compact: true, action: overlayButton(actions.chooseLabel ?? CARD_TEXT.pick, () => actions.choose(ally.id)),
  })));
  cards.append(main, list);
  return cards;
}
