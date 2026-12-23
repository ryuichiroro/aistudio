import { DEX_TEXT } from "../data/dex.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { NAME_TEXT } from "../data/hero-name.js";
import { TITLE_TEXT } from "../data/strings.ja.js";
import { TEXT, THEME } from "../data/view.js";

const labels = {
  name: NAME_TEXT.title, sound: TEXT.settingsTitle, help: GUIDE_TEXT.title, dex: DEX_TEXT.title, expeditions: "",
};
/** @typedef {keyof typeof labels} TitlePane */

/** タイトルでいちばん手前にある画面を選ぶ。記録・ストック・実績は同じ表示部品を使う。
 * @param {Pick<import("./render.js").ViewState, "started" | "naming" | "soundOpen" | "help" | "dexOpen">} view
 * @param {boolean} expeditions
 * @returns {TitlePane | null} */
export function titleWindowPane(view, expeditions) {
  if (view.started) return null;
  if (expeditions) return "expeditions";
  if (view.naming) return "name";
  if (view.help !== null) return "help";
  if (view.soundOpen) return "sound";
  return view.dexOpen ? "dex" : null;
}

/** 既存の画面をタイトル共通の窓に載せ、閉じたら元の場所へ戻す。
 * @param {() => void} onBack @param {Document} [doc] */
export function createTitleWindow(onBack, doc = document) {
  const element = doc.createElement("div");
  element.className = "title-window-backdrop";
  element.style.background = THEME.overlay;
  element.dataset.backdrop = "";
  element.hidden = true;
  const frame = doc.createElement("section");
  frame.className = "title-window";
  frame.style.setProperty("--title-window-panel", THEME.panel);
  frame.style.setProperty("--title-window-border", THEME.accent);
  frame.style.setProperty("--title-window-scroll", THEME.border);
  frame.dataset.dialog = "title";
  frame.tabIndex = -1;
  const back = doc.createElement("button");
  back.type = "button";
  back.className = "title-window-back";
  back.dataset.choiceSound = "cancel";
  back.textContent = TITLE_TEXT.back;
  back.addEventListener("click", onBack);
  frame.append(back);
  element.append(frame);
  /** @type {Map<TitlePane, { node: HTMLElement, home: Comment, backdrop: boolean }>} */
  const panes = new Map();
  /** @type {TitlePane | null} */
  let shown = null;
  /** @type {HTMLElement | null} */
  let lastFocus = null;

  return {
    element,
    /** @param {TitlePane} key @param {HTMLElement} node */
    register(key, node) {
      const home = doc.createComment(key);
      node.before(home);
      node.dataset.titlePane = key;
      panes.set(key, { node, home, backdrop: node.hasAttribute("data-backdrop") });
    },
    /** @param {TitlePane | null} key */
    show(key) {
      if (key === shown) return;
      const previous = shown ? panes.get(shown) : null;
      if (previous) {
        previous.home.after(previous.node);
        if (previous.backdrop) previous.node.dataset.backdrop = "";
      }
      const next = key ? panes.get(key) : null;
      if (next && key) {
        if (!shown) lastFocus = /** @type {HTMLElement | null} */ (doc.activeElement);
        shown = key;
        if (next.backdrop) delete next.node.dataset.backdrop;
        frame.dataset.pane = key; // 画面ごとの窓の大きさ（help.css）
        back.after(next.node);
        // 実績などの画面は内側の枠にダイアログのラベルを持っている。
        frame.setAttribute("role", key === "expeditions" ? "presentation" : "dialog");
        if (labels[key]) {
          frame.setAttribute("aria-label", labels[key]);
          frame.setAttribute("aria-modal", "true");
        } else {
          frame.removeAttribute("aria-label");
          frame.removeAttribute("aria-modal");
        }
        element.hidden = false;
        frame.focus({ preventScroll: true });
      } else {
        shown = null;
        element.hidden = true;
        const focus = lastFocus;
        lastFocus = null;
        queueMicrotask(() => { if (!shown && focus?.isConnected && !focus.closest("[inert]")) focus.focus({ preventScroll: true }); });
      }
    },
  };
}
