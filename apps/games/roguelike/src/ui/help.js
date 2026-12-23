// 遊び方の画面（GD 49・230 章）: 上の題で章を選び、前へ / 次へでめくる。最後の章は操作の一覧。中身は help-body.js、見た目は help.css。描画のみ。
import { THEME } from "../data/view.js";
import { GUIDE_PAGES, GUIDE_TEXT } from "../data/guide.js";
import { CONTROLS_TEXT } from "../data/guide-controls.js";
import { createControls, createItems, el } from "./help-body.js";
import { setKeyText } from "./key-text.js";

/** 下に続きがあるとみなす、残りの高さ（px。端数の分は数えない） */
const MORE_PX = 4;

/**
 * 画面を作る。
 * @param {{ onPage: (page: number | null) => void }} handlers 章を選んだ（null は閉じる）
 * @returns {{ element: HTMLElement, update: (page: number | null, phone: boolean) => void }} page は開いている章（null なら出さない）。phone なら操作の章でスマホの操作を先に出す
 */
export function createHelp(handlers) {
  const element = el("div", "help");
  Object.assign(element.style, { display: "none", zIndex: "3" });
  for (const [name, color] of Object.entries({ panel: THEME.panel, accent: THEME.accent, border: THEME.border, text: THEME.text, muted: THEME.muted, name: THEME.success })) element.style.setProperty(`--help-${name}`, color);
  element.dataset.dialog = "help";
  element.addEventListener("click", (e) => e.stopPropagation());
  let page = 0;
  let onPhone = false;
  /** 操作の章で見ている端末 @type {import("../data/guide-controls.js").Device} */
  let device = "pc";
  const note = el("span", "help-again");
  setKeyText(note, GUIDE_TEXT.again);
  const head = el("div", "help-head", el("span", "help-title", GUIDE_TEXT.title), note);
  const tabButtons = GUIDE_PAGES.map((p, i) => button(p.title, "cursor", () => handlers.onPage(i)));
  const devices = el("div", "help-devices");
  devices.setAttribute("role", "group");
  devices.setAttribute("aria-label", CONTROLS_TEXT.device);
  const deviceButtons = /** @type {const} */ (["pc", "touch"]).map((id) => ({ id, b: button(CONTROLS_TEXT.devices[id], "cursor", () => { if (id !== device) { device = id; fill(); } }) }));
  devices.append(...deviceButtons.map(({ b }) => b));
  const body = el("div", "help-body");
  const more = el("div", "help-more", GUIDE_TEXT.more);
  const prev = button(GUIDE_TEXT.prev, "cursor", () => { if (page > 0) handlers.onPage(page - 1); });
  const next = button(GUIDE_TEXT.next, "cursor", () => { if (page < GUIDE_PAGES.length - 1) handlers.onPage(page + 1); });
  const close = button(GUIDE_TEXT.close, "cancel", () => handlers.onPage(null));
  close.dataset.titlePaneBack = "";
  close.style.marginLeft = "auto";
  element.append(head, el("div", "help-tabs", ...tabButtons), body, more, el("div", "help-foot", prev, next, close));

  const showMore = () => { more.dataset.on = String(body.scrollHeight - body.clientHeight - body.scrollTop > MORE_PX); };
  body.addEventListener("scroll", showMore);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(showMore).observe(body);
  /** 今の章を、いちばん上から出す */
  const fill = () => {
    const { items } = GUIDE_PAGES[page];
    body.replaceChildren(items.length > 0 ? createItems(items) : createControls(device, devices));
    body.scrollTop = 0;
    tabButtons.forEach((b, i) => current(b, i === page));
    for (const { id, b } of deviceButtons) { current(b, id === device); b.setAttribute("aria-pressed", String(id === device)); }
    enable(prev, page > 0);
    enable(next, page < GUIDE_PAGES.length - 1);
    showMore();
  };
  let shown = "";
  return {
    element,
    update(open, phone) {
      element.style.display = open === null ? "none" : "flex";
      if (open !== null && (shown === "" || phone !== onPhone)) device = phone ? "touch" : "pc"; // 開くたびに、使っている端末から
      onPhone = phone;
      const key = open === null ? "" : `${open}:${phone}`;
      if (key === shown) return;
      shown = key;
      if (open === null) return;
      page = open;
      fill();
    },
  };
}

/** @param {string} label @param {import("../data/sound.js").SelectionSound} sound @param {() => void} onClick @returns {HTMLButtonElement} */
function button(label, sound, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "help-button";
  b.dataset.choiceSound = sound;
  setKeyText(b, label);
  b.addEventListener("click", onClick);
  return b;
}

/** 選んでいるものか（色に加えて、下の太い線でも見せる） @param {HTMLButtonElement} b @param {boolean} on */
function current(b, on) { b.dataset.current = String(on); }

/** @param {HTMLButtonElement} b @param {boolean} on 押せるか */
function enable(b, on) { b.setAttribute("aria-disabled", String(!on)); }
