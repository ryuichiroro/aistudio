import { ALLY_ORDER_TEXT as T } from "../data/achievements.js";
import { THEME } from "../data/view.js";
import { overlayButton } from "./ally-compare.js";

/** @typedef {import("../core/ally-order.js").AllyOrderStatus} AllyOrderStatus */
/** @typedef {{ id: number, name: string }} Member */

/** カードの順番ボタンと、開いたときの案内・入れ替え先。
 * @param {number} id @param {AllyOrderStatus} status @param {readonly Member[]} party 並び順どおり
 * @param {(target: number) => void} onSwap @param {() => void} [onOpen]
 */
export function createAllyOrder(id, status, party, onSwap, onOpen) {
  const choices = document.createElement("div");
  Object.assign(choices.style, { flexBasis: "100%", flexWrap: "wrap", gap: "4px", color: THEME.muted });
  const button = overlayButton(status === "locked" ? T.lockedButton : T.button, () => {
    if (choices.hidden) { onOpen?.(); expand(true); choices.querySelector("button")?.focus(); }
    else expand(false);
  });
  button.dataset.allyOrder = String(id);
  button.dataset.orderFor = String(id);
  button.title = status === "ready" ? T.label : T[status];
  button.setAttribute("aria-label", status === "locked" ? T.lockedButton : T.label);
  button.disabled = status === "enemy" || status === "alone";
  if (button.disabled) Object.assign(button.style, { color: THEME.disabled, cursor: "not-allowed" });
  Object.assign(button.style, { flex: "none", fontSize: "0.8em", padding: "1px 6px", touchAction: "manipulation" });

  /** @param {boolean} open */
  function expand(open) {
    button.setAttribute("aria-expanded", String(open));
    choices.hidden = !open;
    choices.style.display = open ? "flex" : "none";
  }
  expand(false);
  if (status === "locked") {
    choices.setAttribute("role", "status");
    choices.textContent = T.locked;
  } else if (status === "ready") {
    party.forEach((member, index) => {
      if (member.id === id) return;
      const option = overlayButton(T.swapWith(index + 1, member.name), () => { expand(false); button.focus(); onSwap(member.id); });
      option.dataset.orderFor = String(id);
      choices.append(option);
    });
  }
  for (const element of /** @type {HTMLElement[]} */ ([button, choices])) {
    element.addEventListener("click", (e) => e.stopPropagation());
    element.addEventListener("keydown", (e) => {
      // Enter・Space はボタンの操作に使う。ゲーム内の決定や足踏みに渡さない。
      if (e.key === "Enter" || e.key === " ") e.stopPropagation();
      if (e.key === "Escape" && !choices.hidden) { e.stopPropagation(); expand(false); button.focus(); }
    });
  }
  return { button, choices };
}

/** 描き直しの前に、順番変更のどのカードを操作しているか控える。 */
export function focusedAllyOrder() {
  const focused = document.activeElement;
  return focused instanceof HTMLButtonElement ? focused.dataset.orderFor : undefined;
}

/** 描き直したカードの順番ボタンにフォーカスを戻す。 @param {HTMLElement} list @param {string} [id] */
export function restoreAllyOrderFocus(list, id) {
  if (id) /** @type {HTMLButtonElement | null} */ (list.querySelector(`button[data-ally-order="${id}"]`))?.focus({ preventScroll: true });
}
