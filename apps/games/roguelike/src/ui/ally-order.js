// 仲間の順番選びの見た目（GD 248 章）: 「順番」のボタン、カードの番号と金の枠、フォーカス。PC・スマホ・出発前で同じものを使う。描画のみ。
import { ALLY_ORDER_TEXT as T } from "../data/achievements.js";
import { BUTTON, Z } from "../data/design.js";
import { ORDER_MARK } from "../data/panel.js";
import { THEME } from "../data/view.js";
import { createButton } from "./button.js";

/** @typedef {import("../input/order-pick.js").PickView & { status: import("../core/ally-order.js").AllyOrderStatus }} OrderView */
/** @typedef {{ toggle: () => void, press: (id: number) => void }} OrderHandlers */

/** 並べる間、見出しに出す案内。並べていなければ null @param {OrderView} order */
export const orderGuide = (order) => (order.picked ? T.guide(order.picked.length + 1) : null);

/** 仲間の一覧に 1 つだけの「順番」（並べる間は「やめる」）。変えられないときは、押すと reason に理由を出す。解放前は null。
 * @param {OrderView} order @param {() => void} onToggle
 */
export function createOrderButton(order, onToggle) {
  if (order.status === "locked") return null;
  const why = order.status === "ready" ? null : T[order.status];
  const reason = document.createElement("div");
  reason.setAttribute("role", "status");
  reason.style.color = THEME.muted;
  const button = createButton(order.picked ? T.cancel : T.button, (e) => {
    e.stopPropagation();
    if (why) expand(reason.hidden === true);
    else onToggle();
  }, { kind: "small", ...(order.picked ? { sound: "cancel" } : {}) });
  /** @param {boolean} open */
  const expand = (open) => {
    reason.hidden = !open;
    reason.style.display = open ? "block" : "none";
    reason.textContent = open && why ? why : "";
    if (why) button.setAttribute("aria-expanded", String(open));
  };
  expand(false);
  button.dataset.allyOrder = "";
  button.title = why ?? (order.picked ? T.cancelLabel : T.label);
  button.setAttribute("aria-label", order.picked ? T.cancelLabel : T.label);
  Object.assign(button.style, { flex: "none", minWidth: ORDER_MARK.buttonWidth }); // 「やめる」に変わっても動かない幅
  button.addEventListener("keydown", (e) => { if (e.key === "Escape" && !reason.hidden) { e.stopPropagation(); expand(false); } });
  return { button, reason };
}

/** 絵の角に番号の枠を重ねる（並びには影響しない）。0 は空の枠 @param {HTMLElement} portrait @param {number} n @param {boolean} gold 金で塗るか @param {boolean} [small] 絵が小さいか */
export function addOrderMark(portrait, n, gold, small = false) {
  const { size, fontSize, offset } = small ? ORDER_MARK.small : ORDER_MARK.normal;
  const mark = document.createElement("span");
  mark.dataset.orderMark = String(n);
  mark.textContent = n > 0 ? String(n) : "";
  Object.assign(mark.style, {
    position: "absolute", left: offset, top: offset, zIndex: Z.inner, boxSizing: "border-box", width: size, height: size,
    display: "flex", alignItems: "center", justifyContent: "center", fontSize, lineHeight: "1", fontWeight: "bold", pointerEvents: "none", borderRadius: `${THEME.radius}px`,
    border: `${ORDER_MARK.line} ${n > 0 ? "solid" : "dashed"} ${gold ? BUTTON.line : THEME.strong}`, background: gold ? THEME.accent : n > 0 ? THEME.panel : THEME.overlay, color: gold ? BUTTON.decide.text : THEME.strong,
  });
  portrait.append(mark);
}

/** 並べる間のカードにする: 番号の枠、押したカードの金の枠、キーで選ぶ役割。押したときの処理は付けない。
 * @param {{ card: HTMLElement, target: HTMLElement, portrait: HTMLElement }} parts target はフォーカスする部分 @param {{ id: number, name: string }} member @param {readonly number[]} picked @param {boolean} [small] 絵が小さいか
 */
export function markOrderCard({ card, target, portrait }, { id, name }, picked, small) {
  const n = picked.indexOf(id) + 1;
  addOrderMark(portrait, n, n > 0, small);
  if (n > 0) Object.assign(card.style, { borderColor: THEME.accent, boxShadow: `0 0 0 ${ORDER_MARK.frame} ${THEME.accent}` });
  target.dataset.orderCard = String(id);
  target.tabIndex = 0;
  target.setAttribute("role", "button");
  target.setAttribute("aria-pressed", String(n > 0));
  target.setAttribute("aria-label", n > 0 ? T.cardLabel(n, name) : name);
}

/** 描き直しをまたいでフォーカスを保つ: 並べ始めたら最初のカード、並べる間は押したカード、終わったら「順番」。 @param {HTMLElement} root */
export function createOrderFocus(root) {
  let was = false;
  /** 選んでいるもの: 「順番」か、カードの id @type {string | undefined} */
  let held;
  return {
    /** 描き直す前に呼ぶ */
    keep() {
      const now = /** @type {HTMLElement | null} */ (document.activeElement);
      held = !now || !root.contains(now) ? undefined : now.dataset.allyOrder !== undefined ? "button" : now.dataset.orderCard;
    },
    /** 描き直したあとに呼ぶ @param {OrderView} order */
    restore({ picked, returned }) {
      const on = picked !== null;
      const now = document.activeElement;
      if (on && was && !held && (!now || now === document.body)) held = String(picked.at(-1)); // カードの余白を押して、選んでいるものがなくなった
      const button = on ? held === "button" && was : held === "button" || (was && returned);
      const selector = button ? "button[data-ally-order]" : on && !was ? "[data-order-card]" : on && held ? `[data-order-card="${held}"]` : null;
      was = on;
      if (selector) /** @type {HTMLElement | null} */ (root.querySelector(selector))?.focus({ preventScroll: true });
    },
  };
}
