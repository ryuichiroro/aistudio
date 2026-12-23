// 出発前の「一緒に行く仲間」（GD 248 章）: 番号・小さい絵・名前のカードを、今の並びの順に出す。並べる間は、このカードを押す。描画のみ。
import { monsterName } from "../core/monster.js";
import { EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { DEPARTURE_PARTY as P } from "../data/panel.js";
import { RECRUIT } from "../data/rules.js";
import { THEME } from "../data/view.js";
import { addOrderMark, createOrderButton, markOrderCard, orderGuide } from "./ally-order.js";
import { allyPortrait } from "./monster-portrait.js";

/**
 * @param {readonly { id: number, ally: import("../core/monster.js").Ally }[]} members 今の並びの順（id はストックの id）
 * @param {number} left 空いている数
 * @param {import("./ally-order.js").OrderView} order
 * @param {import("./ally-order.js").OrderHandlers} handlers
 * @returns {HTMLElement}
 */
export function createDepartureParty(members, left, order, handlers) {
  const { picked } = order;
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", flexDirection: "column", gap: P.gap, marginBottom: P.gap });
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", alignItems: "center", gap: P.gap });
  const title = document.createElement("div");
  title.textContent = orderGuide(order) ?? T.departParty(left);
  title.setAttribute("aria-live", "polite");
  Object.assign(title.style, { flex: "1", minWidth: "0", color: picked ? THEME.accent : THEME.text });
  const swap = createOrderButton(order, handlers.toggle);
  if (swap) Object.assign(swap.button.style, { minWidth: P.buttonWidth, minHeight: P.tapHeight, padding: P.tapPadding });
  head.append(title, ...(swap ? [swap.button] : []));
  const row = document.createElement("div");
  Object.assign(row.style, { display: "grid", gridTemplateColumns: `repeat(${RECRUIT.maxAllies}, minmax(0, 1fr))`, gap: P.gap, maxWidth: P.maxWidth });
  row.append(...members.map(({ id, ally }, i) => {
    const name = monsterName(ally);
    const card = document.createElement("div");
    card.dataset.departMember = String(id);
    Object.assign(card.style, {
      display: "flex", alignItems: "center", gap: P.gap, minWidth: "0", minHeight: P.tapHeight, boxSizing: "border-box", padding: P.padding,
      background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: picked ? "pointer" : "default",
    });
    const portrait = allyPortrait(ally, P.spriteScale);
    const label = document.createElement("div");
    label.textContent = name;
    Object.assign(label.style, { flex: "1", minWidth: "0", overflowWrap: "anywhere", fontSize: P.fontSize, lineHeight: P.lineHeight, color: THEME.strong, fontWeight: "bold" });
    card.append(portrait, label);
    if (picked) {
      markOrderCard({ card, target: card, portrait }, { id, name }, picked);
      card.addEventListener("click", () => handlers.press(id));
    } else addOrderMark(portrait, i + 1, false);
    return card;
  }));
  element.append(head, ...(swap ? [swap.reason] : []), row);
  return element;
}
