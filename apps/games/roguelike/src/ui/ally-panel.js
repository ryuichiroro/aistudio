// 仲間欄の切り替え（GD 226 章）: スマホのタブの中では ui/ally-phone.js、ほかは ui/allies.js のカードを出す。描画のみ。
import { allyOrderStatus } from "../core/ally-order.js";
import { createAllyCards } from "./allies.js";
import { createPhoneAllies } from "./ally-phone.js";

/**
 * @param {import("./render-types.js").Handlers} handlers
 * @param {(id: number) => void} openAlly その仲間のステータス画面を開く
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @returns {{ element: HTMLElement, update: (state: import("../core/reduce.js").GameState, view: import("./render-types.js").ViewState, tabs: boolean) => void }} tabs はタブで切り替える並べ方か
 */
export function createAllyPanel(handlers, openAlly, tooltip) {
  const onTactic = (/** @type {number | null} */ id) => handlers.onInput({ type: "tactic", id });
  const onOrder = { toggle: () => handlers.onInput({ type: "order" }), press: (/** @type {number} */ id) => handlers.onInput({ type: "orderPick", id }) };
  const cards = createAllyCards(openAlly, onTactic, onOrder, tooltip);
  const phone = createPhoneAllies(openAlly, onTactic, onOrder, tooltip);
  const element = document.createElement("div");
  return {
    element,
    update(state, view, tabs) {
      const compact = tabs && view.phone;
      const shown = compact ? phone : cards;
      if (shown.element.parentElement !== element) element.replaceChildren(shown.element);
      const order = { status: allyOrderStatus(handlers.achieved(), state.allies.length, state), ...handlers.order.view() };
      if (compact) phone.update(state, view.alliesOpen, order);
      else cards.update(state, view.alliesOpen, !tabs, order);
    },
  };
}
