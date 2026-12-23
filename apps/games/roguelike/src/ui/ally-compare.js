// 冒険中の勧誘とクリア後のストックで使う比較・入れ替え部品。
import { monsterName } from "../core/monster.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { createButton } from "./button.js";
import { withoutBuff } from "./card-model.js";
import { createMonsterCard } from "./monster-card.js";

/** @typedef {import("../core/monster.js").Ally} Ally */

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
  const decline = createButton(actions.skipLabel ?? CARD_TEXT.giveUp, actions.decline, { kind: "cancel", sound: "cancel" });
  const main = createMonsterCard(fresh, tooltip, { big: true, compact: true, heading: CARD_TEXT.fresh, under: actions.under,
    action: decline });
  main.style.flex = `1 1 ${size.freshMin}px`;
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridAutoRows: "1fr", gap: "5px", flex: `2 1 ${size.listMin}px`, minWidth: "0" });
  list.append(...allies.map((ally) => {
    const label = actions.chooseLabel ?? CARD_TEXT.pick;
    const action = createButton(label, () => actions.choose(ally.id), { kind: "decide" });
    action.setAttribute("aria-label", EXPEDITION_TEXT.cardAction(label, monsterName(ally)));
    return createMonsterCard(withoutBuff(ally), tooltip, { rival: fresh, compact: true, action });
  }));
  cards.append(main, list);
  return cards;
}
