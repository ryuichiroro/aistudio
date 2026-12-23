import { ALLY_ORDER_TEXT as T } from "../data/achievements.js";
import { THEME } from "../data/view.js";
import { overlayButton } from "./ally-compare.js";

/** @typedef {import("../core/ally-order.js").AllyOrderStatus} AllyOrderStatus */
/** @typedef {{ id: number, name: string }} Member */

/** フォーカスを戻すための名前 */
const KEY = "party";

/** 仲間の一覧に 1 つだけの順番ボタンと選択肢（GD 226・228 章）。入れ替える 2 体を選ぶ。変えられないときは、押すと理由を出す。解放前は null。
 * @param {AllyOrderStatus} status @param {readonly Member[]} party 並び順どおり @param {(id: number, target: number) => void} onSwap
 */
export function createPartyOrder(status, party, onSwap) {
  if (status === "locked") return null;
  const choices = document.createElement("div");
  Object.assign(choices.style, { flexBasis: "100%", flexWrap: "wrap", gap: "4px", color: THEME.muted });
  const button = overlayButton(T.button, () => {
    if (choices.hidden) { expand(true); choices.querySelector("button")?.focus(); }
    else expand(false);
  });
  button.dataset.allyOrder = KEY;
  button.dataset.orderFor = KEY;
  button.title = status === "ready" ? T.label : T[status];
  button.setAttribute("aria-label", T.label);
  Object.assign(button.style, { flex: "none", fontSize: "0.8em", padding: "1px 6px", touchAction: "manipulation" });

  /** @param {boolean} open */
  function expand(open) {
    button.setAttribute("aria-expanded", String(open));
    choices.hidden = !open;
    choices.style.display = open ? "flex" : "none";
  }
  expand(false);
  if (status !== "ready") {
    choices.setAttribute("role", "status");
    choices.textContent = T[status];
  } else party.forEach((a, i) => party.slice(i + 1).forEach((b, j) => {
    const option = overlayButton(T.swapPair(i + 1, a.name, i + j + 2, b.name), () => { expand(false); button.focus(); onSwap(a.id, b.id); });
    option.dataset.orderFor = KEY;
    choices.append(option);
  }));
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

/** 描き直しの前に、順番変更のボタンか選択肢を操作しているか控える。 */
export function focusedAllyOrder() {
  const focused = document.activeElement;
  return focused instanceof HTMLButtonElement ? focused.dataset.orderFor : undefined;
}

/** 描き直した順番ボタンにフォーカスを戻す。 @param {HTMLElement} list @param {string} [id] */
export function restoreAllyOrderFocus(list, id) {
  if (id) /** @type {HTMLButtonElement | null} */ (list.querySelector(`button[data-ally-order="${id}"]`))?.focus({ preventScroll: true });
}
