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
  return orderControl(String(id), status, party.flatMap((member, index) => (member.id === id ? [] : [{ label: T.swapWith(index + 1, member.name), swap: () => onSwap(member.id) }])), onOpen);
}

/** 仲間欄に 1 つだけの順番ボタン（スマホ。GD 226 章）。入れ替える 2 体を選ぶ。変えられないときは、押すと理由を出す。解放前は null。
 * @param {AllyOrderStatus} status @param {readonly Member[]} party 並び順どおり @param {(id: number, target: number) => void} onSwap
 */
export function createPartyOrder(status, party, onSwap) {
  if (status === "locked") return null;
  const pairs = party.flatMap((a, i) => party.slice(i + 1).map((b, j) => ({ label: T.swapPair(i + 1, a.name, i + j + 2, b.name), swap: () => onSwap(a.id, b.id) })));
  return orderControl("party", status, pairs, undefined, true);
}

/** 順番ボタンと選択肢。
 * @param {string} key フォーカスを戻すための名前 @param {AllyOrderStatus} status @param {readonly { label: string, swap: () => void }[]} options
 * @param {() => void} [onOpen] @param {boolean} [explain] 変えられないときも押せて、理由を出すか
 */
function orderControl(key, status, options, onOpen, explain = false) {
  const choices = document.createElement("div");
  Object.assign(choices.style, { flexBasis: "100%", flexWrap: "wrap", gap: "4px", color: THEME.muted });
  const button = overlayButton(status === "locked" ? T.lockedButton : T.button, () => {
    if (choices.hidden) { onOpen?.(); expand(true); choices.querySelector("button")?.focus(); }
    else expand(false);
  });
  button.dataset.allyOrder = key;
  button.dataset.orderFor = key;
  button.title = status === "ready" ? T.label : T[status];
  button.setAttribute("aria-label", status === "locked" ? T.lockedButton : T.label);
  button.disabled = !explain && (status === "enemy" || status === "alone");
  if (button.disabled) Object.assign(button.style, { color: THEME.muted, cursor: "not-allowed" });
  Object.assign(button.style, { flex: "none", fontSize: "0.8em", padding: "1px 6px", touchAction: "manipulation" });

  /** @param {boolean} open */
  function expand(open) {
    button.setAttribute("aria-expanded", String(open));
    choices.hidden = !open;
    choices.style.display = open ? "flex" : "none";
  }
  expand(false);
  if (status === "locked" || (explain && status !== "ready")) {
    choices.setAttribute("role", "status");
    choices.textContent = T[status];
  } else if (status === "ready") {
    for (const { label, swap } of options) {
      const option = overlayButton(label, () => { expand(false); button.focus(); swap(); });
      option.dataset.orderFor = key;
      choices.append(option);
    }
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
