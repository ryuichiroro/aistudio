import { DEX_TEXT } from "../data/dex.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { NAME_TEXT } from "../data/hero-name.js";
import { TITLE_TEXT } from "../data/strings.ja.js";
import { TEXT } from "../data/view.js";

const labels = {
  name: NAME_TEXT.title, sound: TEXT.settingsTitle, help: GUIDE_TEXT.title, dex: DEX_TEXT.title, expeditions: "",
  hub: TITLE_TEXT.companions, restart: TITLE_TEXT.startOver,
};
/** @typedef {keyof typeof labels} TitlePane */

/** タイトルでいちばん手前にある画面を選ぶ。記録・ストック・実績は同じ表示部品を使う。「仲間と記録」から開いた画面は、その上に重なる。
 * @param {Pick<import("./render.js").ViewState, "started" | "naming" | "soundOpen" | "help" | "dexOpen" | "titleMenu">} view
 * @param {boolean} expeditions
 * @returns {TitlePane | null} */
export function titleWindowPane(view, expeditions) {
  if (view.started) return null;
  if (expeditions) return "expeditions";
  if (view.naming) return "name";
  if (view.help !== null) return "help";
  if (view.soundOpen) return "sound";
  return view.dexOpen ? "dex" : view.titleMenu ?? null;
}

/** 冒険中と同じ窓を、タイトルでは幕の中央に載せ、閉じたら元の場所へ戻す（大きさは title.css）。枠と「戻る」は、それぞれの窓のもの（ui/window.js）。フォーカスは ui/layers.js が frame に置く。
 * @param {Document} [doc] */
export function createTitleWindow(doc = document) {
  const element = doc.createElement("div");
  element.className = "win-backdrop title-window-backdrop";
  element.dataset.backdrop = "";
  element.hidden = true;
  const frame = doc.createElement("section");
  frame.className = "title-window";
  frame.dataset.dialog = "title";
  frame.tabIndex = -1;
  element.append(frame);
  /** @type {Map<TitlePane, { node: HTMLElement, home: Comment, backdrop: boolean }>} */
  const panes = new Map();
  /** @type {TitlePane | null} */
  let shown = null;

  return {
    element,
    frame,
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
        shown = key;
        if (next.backdrop) delete next.node.dataset.backdrop;
        frame.append(next.node);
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
      } else {
        shown = null;
        element.hidden = true;
      }
    },
  };
}
