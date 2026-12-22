// 情報パネルの中身（GD 37.3）: 持ち物・仲間・ログ。広い画面では縦に並べ、スマホではタブで切り替える。どれも決まった高さの中でスクロールする。描画のみ。
import { THEME, TEXT, LAYOUT, LOG_LINES } from "../data/view.js";
import { PANEL, PANEL_TEXT } from "../data/panel.js";
import { ALLY_DANGER_TEXT } from "../data/ally-danger.js";
import { INVENTORY_MAX, RECRUIT } from "../data/rules.js";
import { adventureLogText } from "../data/strings.ja.js";
import { setKeyText } from "./key-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../data/panel.js").PanelTab} PanelTab */

/**
 * @param {{ items: HTMLElement, allies: HTMLElement, pad: HTMLElement }} parts items は持ち物欄、allies は仲間のカード、pad は 8 方向パッド
 * @returns {{ element: HTMLElement, latest: HTMLElement, setTabs: (on: boolean) => void, update: (state: GameState, selected: { items: boolean, allies: boolean }) => void }}
 *   latest は盤面に重ねる最新のログ。setTabs はタブで切り替えるか。selected は I・P で選んでいるか（選んだときにそのタブへ移る）
 */
export function createPanel(parts) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", gap: `${LAYOUT.gap}px`, flex: "1 1 0", minHeight: "0", overflow: "hidden" });
  const content = document.createElement("div");
  Object.assign(content.style, { display: "flex", flexDirection: "column", gap: `${LAYOUT.gap}px`, flex: "1 1 0", minWidth: "0", minHeight: "0" });
  const tabRow = document.createElement("div");
  Object.assign(tabRow.style, { gap: "4px", flex: "none" });
  tabRow.addEventListener("click", (e) => e.stopPropagation());
  const log = document.createElement("div");
  log.style.whiteSpace = "pre-wrap";
  /** @type {Record<PanelTab, HTMLElement>} */
  const sections = { log, items: parts.items, allies: parts.allies };
  for (const [name, el] of Object.entries(sections)) {
    el.dataset.section = name;
    Object.assign(el.style, { overflowY: "auto", overflowX: "hidden", minHeight: "0" });
  }
  const latest = document.createElement("div");
  latest.dataset.log = "latest";
  Object.assign(latest.style, {
    padding: "2px 6px", pointerEvents: "none", background: THEME.overlay,
    whiteSpace: "pre", overflow: "hidden", textOverflow: "ellipsis",
  });

  let tabs = false;
  /** @type {PanelTab} */
  let active = "items";
  let was = { items: false, allies: false };
  let shownLog = "";
  const buttons = /** @type {const} */ (["items", "allies", "log"]).map((name) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tab = name;
    b.dataset.choiceSound = "cursor";
    Object.assign(b.style, {
      flex: "1 1 0", minWidth: "0", height: `${PANEL.tabHeight}px`, padding: "0 2px", font: "inherit", fontSize: "0.9em", whiteSpace: "nowrap", overflow: "hidden",
      background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, cursor: "pointer", touchAction: "manipulation",
    });
    b.addEventListener("click", () => { active = name; arrange(); });
    return { name, b };
  });
  tabRow.append(...buttons.map((t) => t.b));
  content.append(tabRow, log, parts.items, parts.allies);
  element.append(content, parts.pad);

  const arrange = () => {
    element.style.flexDirection = tabs ? "row" : "column"; // タブのときはパッドを横に並べ、盤面の大きさを変えない
    tabRow.style.display = tabs ? "flex" : "none";
    for (const { name, b } of buttons) {
      b.style.borderColor = name === active ? THEME.accent : THEME.border;
      b.style.color = name === active ? THEME.accent : THEME.text;
    }
    for (const [name, el] of Object.entries(sections)) {
      el.style.display = !tabs || name === active ? "block" : "none";
      el.style.flex = !tabs && name === "log" ? "none" : "1 1 0";
    }
    log.style.height = tabs ? "auto" : `${LOG_LINES * PANEL.statusLine}px`;
    latest.style.display = tabs && active !== "log" ? "block" : "none";
    log.scrollTop = log.scrollHeight;
  };
  arrange();

  return {
    element,
    latest,
    setTabs(on) {
      if (on === tabs) return;
      tabs = on;
      arrange();
    },
    update(state, selected) {
      const opened = selected.items && !was.items ? "items" : selected.allies && !was.allies ? "allies" : null;
      was = { ...selected };
      if (opened) { active = opened; arrange(); }
      setKeyText(buttons[0].b, TEXT.inventoryTitle(state.inventory.length, INVENTORY_MAX));
      setKeyText(buttons[1].b, `${TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies)}${state.allies.some((a) => a.warned) ? ALLY_DANGER_TEXT.mark : ""}`);
      buttons[2].b.textContent = PANEL_TEXT.logTitle;
      const lines = state.log.map(adventureLogText);
      const text = lines.join("\n");
      if (text === shownLog) return;
      shownLog = text;
      log.textContent = text;
      log.scrollTop = log.scrollHeight;
      latest.textContent = lines.slice(-PANEL.overlayLines).join("\n");
    },
  };
}
