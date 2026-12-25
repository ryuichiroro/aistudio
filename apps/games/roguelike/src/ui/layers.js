// 重なった窓のうち、いちばん手前だけを Tab と読み上げで選べるようにし、閉じたら開く前に選んでいた部品へ戻す（GD 213 章）。どの窓が開いているかは ui/render.js が渡す。

/**
 * 開いている窓 1 つ。同じ要素の中身だけが替わるもの（ステータスとお別れの確認など）は、element を同じにして id を変える。
 * @typedef {object} Layer
 * @property {string} id
 * @property {HTMLElement} element
 * @property {HTMLElement} [frame] 開いたときにフォーカスを置く枠（省くと element）
 * @property {boolean} [soft] 背後をマウスと指では使える窓か（枠の外を押しても閉じないもの。input/outside.js）
 * @property {boolean} [base] タイトルや終了画面のように、下へ戻らない画面か
 * @property {"always" | "never"} [back] 手前の窓を閉じたとき、開く前の部品へ戻すか。always はマウスで開いた窓でも戻し、never は戻さず枠を選ぶ。省くと、キーで開いた窓だけ戻す
 */
/** 選んでいた部品。作り直されていても同じ場所の部品へ戻せるように、名前と、同じ名前の中での番目も覚える @typedef {{ element: HTMLElement, label: string, nth: number, source: string | undefined, pointed: boolean }} Opener */

const CONTROLS = "a[href], button, input, select, summary, [tabindex]:not([tabindex=\"-1\"])";

/** @param {HTMLElement} el */
const labelOf = (el) => [el.tagName, el.dataset.slot ?? el.getAttribute("aria-label") ?? el.textContent].join("|");

/**
 * @param {HTMLElement} root 画面全体。窓はこの中のどこにあってもよい
 * @param {Document} [doc]
 */
export function createLayers(root, doc = document) {
  /** 開いた順。同じ要素の窓は、要素が開いている間は残す @type {{ id: string, element: HTMLElement, opener: Opener | null }[]} */
  let stack = [];
  /** @type {{ element: HTMLElement, soft: boolean }[]} */
  let closed = [];
  /** @type {Layer | null} */
  let front = null;
  /** @type {Opener | null} */
  let held = null;
  /** 小さなメニュー（data-menu）を開く前に選んでいた部品 @type {HTMLElement | null} */
  let beforeMenu = null;
  /** 最後の操作がマウスか指か */
  let pointed = false;

  const active = () => /** @type {HTMLElement | null} */ (doc.activeElement);
  /** @param {ParentNode} parent @returns {HTMLElement[]} */
  const controls = (parent) => [.../** @type {NodeListOf<HTMLElement>} */ (parent.querySelectorAll(CONTROLS))];
  const inMenu = (/** @type {EventTarget | null} */ target) => target instanceof HTMLElement && target.closest("[data-menu]") !== null;

  doc.addEventListener("focusin", (e) => { if (!inMenu(e.target)) beforeMenu = /** @type {HTMLElement} */ (e.target); }, true);
  doc.addEventListener("focusout", (e) => { if (!inMenu(e.target) && !e.relatedTarget) beforeMenu = null; }, true);
  doc.addEventListener("pointerdown", () => { pointed = true; }, true);
  doc.addEventListener("keydown", (e) => { // 背後を inert にしない窓では、Tab を窓の中で一周させる
    pointed = false;
    if (e.key !== "Tab" || e.ctrlKey || e.altKey || e.metaKey || !front?.soft) return;
    const list = controls(front.element).filter((el) => el.getClientRects().length > 0 && !el.matches(":disabled"));
    const at = list.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
    if (at >= 0 && at !== (e.shiftKey ? 0 : list.length - 1)) return;
    e.preventDefault();
    (e.shiftKey ? list.at(-1) : list[0])?.focus();
  }, true);

  /** いちばん手前の窓と、それを含む要素のほかを選べなくする。知らせの欄（role=status）は読み上げを残す @param {Layer | null} layer */
  const isolate = (layer) => {
    for (const { element, soft } of closed) {
      if (soft) element.removeAttribute("aria-hidden");
      else element.inert = false;
    }
    closed = [];
    if (!layer) return;
    const soft = Boolean(layer.soft);
    for (let el = layer.element; el !== root && el.parentElement; el = el.parentElement) {
      for (const other of /** @type {Iterable<HTMLElement>} */ (el.parentElement.children)) {
        if (other === el || other.getAttribute("role") === "status" || (soft ? other.hasAttribute("aria-hidden") : other.inert)) continue;
        if (soft) other.setAttribute("aria-hidden", "true");
        else other.inert = true;
        closed.push({ element: other, soft });
      }
    }
  };

  /** 覚えた部品へ戻す。消えていれば同じ場所の部品、それもなければ窓の枠（窓がなければ何も選ばない） @param {Opener | null} opener @param {HTMLElement | null} frame */
  const restore = (opener, frame) => {
    if (opener) {
      const again = () => controls(root).filter((el) => labelOf(el) === opener.label)[opener.nth];
      for (const find of [() => opener.element, again]) {
        const el = find();
        if (!el?.isConnected) continue;
        el.focus({ preventScroll: true });
        if (active() !== el) continue; // 隠れているか、使えない
        if (opener.source) doc.documentElement.dataset.focus = opener.source; // マウスで開いた窓を Esc で閉じても、選択枠は出さない
        return;
      }
    }
    if (frame) frame.focus({ preventScroll: true });
    else active()?.blur();
  };

  return {
    /** 開いている窓があるか */
    isOpen: () => stack.length > 0,
    /** 画面を描き直す前に呼ぶ: 今選んでいる部品を覚える（描き直すと消えることがある） */
    remember() {
      const now = active();
      const element = inMenu(now) ? beforeMenu : now;
      held = null;
      if (!element || element === doc.body || !root.contains(element)) return;
      const label = labelOf(element);
      held = { element, label, nth: controls(root).filter((el) => labelOf(el) === label).indexOf(element), source: doc.documentElement.dataset.focus, pointed };
    },
    /** 描き直したあとに呼ぶ。 @param {readonly Layer[]} open 開いている窓（後ろから手前の順） */
    update(open) {
      const top = open.at(-1) ?? null;
      const known = top ? stack.findIndex((s) => s.id === top.id) : -1;
      if (top ? known >= 0 && known === stack.length - 1 : stack.length === 0) return;
      front = top;
      isolate(top);
      /** @type {Opener | null | undefined} */
      let back;
      const shown = new Set(open.map((l) => l.element));
      while (stack.length > 0 && (known >= 0 ? stack.length - 1 > known : top?.base || !shown.has(stack[stack.length - 1].element))) back = stack.pop()?.opener;
      const frame = top ? top.frame ?? top.element : null;
      if (frame && !frame.hasAttribute("tabindex")) frame.tabIndex = -1;
      if (!top || known >= 0) {
        const returns = top?.back === "always" || (top?.back !== "never" && !back?.pointed); // マウスで押したボタンへ戻すと、次の Enter や Space で同じ窓がまた開く
        restore(returns ? back ?? null : null, frame);
        return;
      }
      stack.push({ id: top.id, element: top.element, opener: top.base ? null : back === undefined ? held : back });
      if (frame && !frame.contains(active())) frame.focus({ preventScroll: true }); // 自分で入力欄などを選ぶ窓は、そのまま
    },
  };
}
