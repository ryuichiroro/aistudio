// 遊び方の画面（GD 49・230 章）: 上の題で章を選び、前へ / 次へでめくる。最後の章は操作の一覧。中身は help-body.js、見た目は help.css。描画のみ。
import { createButton, setCurrent, setDisabled } from "./button.js";
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { GUIDE_PAGES, GUIDE_TEXT } from "../data/guide.js";
import { CONTROLS_TEXT } from "../data/guide-controls.js";
import { createControls, createItems, el } from "./help-body.js";
import { createTabs } from "./tabs.js";
import { createWindow } from "./window.js";

/** 下に続きがあるとみなす、残りの高さ（px。端数の分は数えない） */
const MORE_PX = 4;

/**
 * 画面を作る。
 * @param {{ onPage: (page: number | null) => void }} handlers 章を選んだ（null は閉じる）
 * @returns {{ element: HTMLElement, update: (page: number | null, phone: boolean, closeKind?: import("./window.js").CloseKind) => void }} closeKind は右上のボタンの言い方。page は開いている章（null なら出さない）。phone なら操作の章でスマホの操作を先に出す
 */
export function createHelp(handlers) {
  const win = createWindow("help", { size: "large", dim: true, zIndex: Z.panel, onClose: () => handlers.onPage(null) });
  const { element, body } = win;
  element.className += " help";
  for (const [name, color] of Object.entries({ muted: THEME.muted, name: THEME.success })) element.style.setProperty(`--help-${name}`, color);
  let page = 0;
  let onPhone = false;
  /** 操作の章で見ている端末 @type {import("../data/guide-controls.js").Device} */
  let device = "pc";
  win.heading(GUIDE_TEXT.title, GUIDE_TEXT.again);
  const tabs = createTabs(GUIDE_PAGES.map((p, i) => ({ id: i, label: p.title })), { label: GUIDE_TEXT.title, panel: body, onPick: (i) => handlers.onPage(i) });
  const devices = el("div", "help-devices");
  devices.setAttribute("role", "group");
  devices.setAttribute("aria-label", CONTROLS_TEXT.device);
  const deviceButtons = /** @type {const} */ (["pc", "touch"]).map((id) => ({ id, b: createButton(CONTROLS_TEXT.devices[id], () => { if (id !== device) { device = id; fill(); } }, { sound: "cursor" }) }));
  devices.append(...deviceButtons.map(({ b }) => b));
  body.className += " help-body";
  const more = el("div", "help-more", GUIDE_TEXT.more);
  const prev = createButton(GUIDE_TEXT.prev, () => handlers.onPage(page - 1), { sound: "cursor" });
  const next = createButton(GUIDE_TEXT.next, () => handlers.onPage(page + 1), { sound: "cursor" });
  win.foot.append(prev, next);
  win.pin([tabs.element], [more]);

  const showMore = () => { more.dataset.on = String(body.scrollHeight - body.clientHeight - body.scrollTop > MORE_PX); };
  body.addEventListener("scroll", showMore);
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(showMore).observe(body);
  /** 今の章を、いちばん上から出す */
  const fill = () => {
    const { items } = GUIDE_PAGES[page];
    body.replaceChildren(items.length > 0 ? createItems(items) : createControls(device, devices));
    body.scrollTop = 0;
    tabs.set(page);
    for (const { id, b } of deviceButtons) { setCurrent(b, id === device); b.setAttribute("aria-pressed", String(id === device)); }
    setDisabled(prev, page <= 0);
    setDisabled(next, page >= GUIDE_PAGES.length - 1);
    showMore();
  };
  let shown = "";
  return {
    element,
    update(open, phone, closeKind = "close") {
      win.show(open !== null);
      win.closeAs(closeKind);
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
