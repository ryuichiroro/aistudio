// 情報パネルの中身（GD 37.3）: 持ち物・仲間・ログ。広い画面では縦に並べ、スマホではタブで切り替える。どれも決まった高さの中でスクロールする。描画のみ。
import { FOCUS_ROOM } from "../data/design.js";
import { THEME, TEXT, LAYOUT, LOG_LINES } from "../data/view.js";
import { PANEL, PANEL_TEXT } from "../data/panel.js";
import { ALLY_DANGER_TEXT } from "../data/ally-danger.js";
import { INVENTORY_MAX, RECRUIT } from "../data/rules.js";
import { createButton, setCurrent } from "./button.js";
import { setKeyText } from "./key-text.js";
import { createLogView } from "./log-view.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../data/panel.js").PanelTab} PanelTab */

/**
 * 縦に並べるときの、ログの行数（GD 238 章）。持ち物と仲間に要る高さを先に取り、残りをログに回す。足りなければ LOG_LINES 行まで縮める。
 * @param {number} room 3 つの欄を合わせた高さ（px） @param {number} items 持ち物欄の中身の高さ @param {number} allies 仲間欄の中身の高さ
 * @returns {number}
 */
export const logLines = (room, items, allies) => Math.max(LOG_LINES, Math.floor((room - items - allies) / PANEL.statusLine));

/**
 * @param {{ items: HTMLElement, allies: HTMLElement, pad: HTMLElement, onTab: () => void }} parts items は持ち物欄、allies は仲間のカード、pad は 8 方向パッド、onTab はほかのタブを押したとき
 * @returns {{ element: HTMLElement, latest: HTMLElement, setTabs: (on: boolean) => void, update: (state: GameState, selected: { items: boolean, allies: boolean, pad?: boolean }, voices?: readonly import("../input/hunger.js").Voice[]) => void, fit: (state: GameState) => void }}
 *   fit は、持ち物と仲間の欄を描いたあとに呼び、余った高さをログに回す。latest は盤面に重ねる最新のログ。setTabs はタブで切り替えるか。selected は I・P で選んでいるか（選んだときにそのタブへ移る）。pad は 8 方向パッドを出すか
 */
export function createPanel(parts) {
  const element = document.createElement("div");
  Object.assign(element.style, { display: "flex", gap: `${LAYOUT.gap}px`, flex: "1 1 0", minHeight: "0", overflow: "clip" });
  element.style.setProperty("overflow-clip-margin", FOCUS_ROOM); // 端のタブの選択枠を切らない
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
    if (name !== "log") Object.assign(el.style, { padding: FOCUS_ROOM, margin: `-${FOCUS_ROOM}` }); // 端のマスとボタンの選択枠を切らない。中身の位置は変えない
  }
  const latest = document.createElement("div");
  latest.dataset.log = "latest";
  Object.assign(latest.style, {
    padding: "2px var(--log-room, 6px) 2px 6px", minHeight: "var(--log-min, 0)", pointerEvents: "none", background: THEME.overlay,
    whiteSpace: "nowrap", overflow: "hidden",
  });

  let tabs = false;
  /** @type {PanelTab} */
  let active = "items";
  let was = { items: false, allies: false };
  const logView = createLogView(log, latest);
  const buttons = /** @type {const} */ (["items", "allies", "log"]).map((name) => {
    const b = createButton("", () => { if (name !== active) parts.onTab(); active = name; arrange(); }, { layout: "tab", sound: "cursor" });
    b.dataset.tab = name;
    Object.assign(b.style, { flex: "1 1 0", height: `${PANEL.tabHeight}px`, fontSize: "0.9em", whiteSpace: "nowrap" });
    return { name, b };
  });
  tabRow.append(...buttons.map((t) => t.b));
  content.append(tabRow, log, parts.items, parts.allies);
  element.append(content, parts.pad);

  let lines = LOG_LINES;
  /** 前に測ったときの広さと人数・個数と、要る高さ */
  let need = { key: "", items: 0, allies: 0 };
  const arrange = () => {
    element.style.flexDirection = tabs ? "row" : "column"; // タブのときはパッドを横に並べ、盤面の大きさを変えない
    tabRow.style.display = tabs ? "flex" : "none";
    for (const { name, b } of buttons) setCurrent(b, name === active);
    for (const [name, el] of Object.entries(sections)) {
      el.style.display = !tabs || name === active ? "block" : "none";
      el.style.flex = tabs ? "1 1 0" : name === "log" ? "none" : "0 1 auto";
    }
    log.style.height = tabs ? "auto" : `${lines * PANEL.statusLine}px`;
    latest.style.display = tabs ? "block" : "none";
    latest.style.visibility = active === "log" ? "hidden" : "visible"; // ログのタブでも場所は残し、ヒントを小さい地図に重ねない（GD 253 章）
    logView.toEnd();
  };
  arrange();
  /** パッドを出すと欄が狭くなるので、タブの幅を文字の長さで分け、入らなければ 2 段にする（GD 246 章） @param {boolean} on */
  const showPad = (on) => {
    parts.pad.style.display = on ? "flex" : "none";
    const tight = on && tabs;
    Object.assign(tabRow.style, { flexWrap: tight ? "wrap" : "nowrap", rowGap: tight ? "8px" : "4px" });
    for (const { b } of buttons) Object.assign(b.style, { flex: tight ? "1 1 auto" : "1 1 0", minWidth: tight ? "44px" : "", fontSize: tight ? "var(--small-text, 0.9em)" : "0.9em" });
  };

  return {
    element,
    latest,
    setTabs(on) {
      if (on === tabs) return;
      tabs = on;
      arrange();
    },
    update(state, selected, voices) {
      const opened = selected.items && !was.items ? "items" : selected.allies && !was.allies ? "allies" : null;
      was = { ...selected };
      if (opened) { active = opened; arrange(); }
      showPad(selected.pad === true);
      setKeyText(buttons[0].b, TEXT.inventoryTitle(state.inventory.length, INVENTORY_MAX));
      setKeyText(buttons[1].b, `${TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies)}${state.allies.some((a) => a.warned) ? ALLY_DANGER_TEXT.mark : ""}`);
      buttons[2].b.textContent = PANEL_TEXT.logTitle;
      logView.update(state, voices);
    },
    fit(state) {
      if (tabs) return;
      const height = content.clientHeight;
      const key = [height, state.inventory.length, state.allies.length].join();
      const [items, allies] = [parts.items, parts.allies].map((el) => el.scrollHeight - 2 * parseFloat(FOCUS_ROOM));
      // 仲間のカードはクールタイムの文字で 1 段伸び縮みするので、同じ顔ぶれの間は高いほうに合わせて、ログの行数を揺らさない
      need = need.key === key ? { key, items: Math.max(items, need.items), allies: Math.max(allies, need.allies) } : { key, items, allies };
      const next = logLines(height - LAYOUT.gap * 2, need.items, need.allies);
      if (next === lines) return;
      lines = next;
      log.style.height = `${lines * PANEL.statusLine}px`;
      logView.toEnd();
    },
  };
}
