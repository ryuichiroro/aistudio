// 合成の素材選びと、連れて帰った仲間の枠がいっぱいのときの入れ替えで使う、比較の部品（GD 237 章）。
import { monsterName } from "../core/monster.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { createButton } from "./button.js";
import { withoutBuff } from "./card-model.js";
import { cardGrid, createMonsterCard } from "./monster-card.js";

/** @typedef {import("../core/monster.js").Ally} Ally */

/**
 * 迎えたい仲間と入れ替え候補を、横に並べる（入らない分は次の段へ）。窓の幅は cardRowWidth(候補の数 + 1)。
 * @param {Ally} fresh @param {readonly Ally[]} allies
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @param {{ decline: () => void, choose: (id: number) => void, skipLabel?: string, chooseLabel?: string, under?: readonly string[] }} actions under は迎えたい仲間の名前の下に出す行
 * @returns {HTMLElement}
 */
export function createAllyCompare(fresh, allies, tooltip, actions) {
  const shared = { compact: true, aligned: true, headed: true };
  const decline = createButton(actions.skipLabel ?? CARD_TEXT.giveUp, actions.decline, { kind: "cancel", sound: "cancel" });
  const label = actions.chooseLabel ?? CARD_TEXT.pick;
  const cards = cardGrid([
    createMonsterCard(fresh, tooltip, { ...shared, heading: CARD_TEXT.fresh, under: actions.under, action: decline }),
    ...allies.map((ally) => {
      const action = createButton(label, () => actions.choose(ally.id), { kind: "decide" });
      action.setAttribute("aria-label", EXPEDITION_TEXT.cardAction(label, monsterName(ally)));
      return createMonsterCard(withoutBuff(ally), tooltip, { ...shared, rival: fresh, action });
    }),
  ]);
  Object.assign(cards.style, { fontSize: MONSTER_CARD.row.compareFont, margin: "0 auto" });
  return cards;
}
