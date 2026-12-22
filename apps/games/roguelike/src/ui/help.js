// 遊び方の画面（GD 49 章）: 上の題で章を選び、前へ / 次へでめくる。最後の章は操作の一覧。描画のみ。
import { createButton, setCurrent, setDisabled } from "./button.js";
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { CONTROLS_HELP, GUIDE_PAGES, GUIDE_TEXT, KEYS_HELP, RECOMMENDED_HELP } from "../data/guide.js";
import { setKeyText } from "./key-text.js";

/**
 * 画面を作る。
 * @param {{ onPage: (page: number | null) => void }} handlers 章を選んだ（null は閉じる）
 * @returns {{ element: HTMLElement, update: (page: number | null, phone: boolean) => void }} page は開いている章（null なら出さない）。phone ならキーの一覧を出さない（GD 37.1）
 */
export function createHelp(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.panel,
    flexDirection: "column", gap: "10px", padding: "14px 16px", width: "min(calc(94 * var(--vw, 1vw)), 620px)", height: "min(calc(88 * var(--dvh, 1dvh)), 520px)",
    boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "help";
  element.addEventListener("click", (e) => e.stopPropagation());
  let page = 0;
  const title = document.createElement("div");
  title.textContent = GUIDE_TEXT.title;
  Object.assign(title.style, { color: THEME.accent, fontSize: "1.1em" });
  const tabs = row();
  const tabButtons = GUIDE_PAGES.map((p, i) => createButton(p.title, () => handlers.onPage(i), { sound: "cursor" }));
  tabs.append(...tabButtons);
  const body = document.createElement("div");
  Object.assign(body.style, { flex: "1 1 0", minHeight: "0", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px" });
  const note = document.createElement("div");
  setKeyText(note, GUIDE_TEXT.again);
  Object.assign(note.style, { color: THEME.muted, fontSize: "0.85em" });
  const foot = row();
  const prev = createButton(GUIDE_TEXT.prev, () => handlers.onPage(page - 1), { sound: "cursor" });
  const next = createButton(GUIDE_TEXT.next, () => handlers.onPage(page + 1), { sound: "cursor" });
  const close = createButton(GUIDE_TEXT.close, () => handlers.onPage(null), { sound: "cancel" });
  close.dataset.titlePaneBack = "";
  close.style.marginLeft = "auto";
  foot.append(prev, next, close);
  element.append(title, tabs, body, note, foot);
  let shown = "";
  return {
    element,
    update(open, phone) {
      element.style.display = open === null ? "none" : "flex";
      const key = open === null ? "" : `${open}:${phone}`;
      if (key === shown) return;
      shown = key;
      if (open === null) return;
      page = open;
      const { items } = GUIDE_PAGES[page];
      body.replaceChildren(...(items.length > 0 ? items.map(([name, text]) => entry(name, text)) : [...(phone ? [] : [listing(RECOMMENDED_HELP), listing(KEYS_HELP)]), listing(CONTROLS_HELP)]));
      body.scrollTop = 0;
      tabButtons.forEach((b, i) => setCurrent(b, i === page));
      setDisabled(prev, page <= 0);
      setDisabled(next, page >= GUIDE_PAGES.length - 1);
    },
  };
}

/** @returns {HTMLElement} 折り返す横の並び */
function row() {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", gap: "6px", flex: "none" });
  return el;
}

/** 見出しと説明 @param {string} name @param {string} text @returns {HTMLElement} */
function entry(name, text) {
  const el = document.createElement("div");
  const head = document.createElement("div");
  head.textContent = name;
  head.style.color = THEME.success;
  const line = document.createElement("div");
  setKeyText(line, text);
  el.append(head, line);
  return el;
}

/** 操作の一覧 @param {readonly string[]} lines @returns {HTMLElement} */
function listing(lines) {
  const el = document.createElement("div");
  Object.assign(el.style, { whiteSpace: "pre-wrap", fontSize: "0.92em" });
  el.textContent = lines.join("\n");
  return el;
}
