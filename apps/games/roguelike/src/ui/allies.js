// 仲間の表示（GD 10・11 章）: HP の行、仲間一覧（選ぶと能力値と個体値）、加わりたがっているときの確認。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { RECRUIT } from "../data/rules.js";
import { monsterName, monsterStats } from "../core/monster.js";
import { ivTotal, rankOf } from "../core/stats.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 仲間の HP の 1 行（仲間がいなければ空）。
 * @param {GameState} state
 * @returns {string}
 */
export function allyBarText(state) {
  return TEXT.allyBar(state.allies.map((a) => ({ name: monsterName(a), hp: a.hp, maxHp: monsterStats(a).hp })));
}

/**
 * 仲間一覧: 見出しは常に、一覧は開いているときだけ。行をクリックすると selectedId の詳細を出す。
 * @param {HTMLElement} el
 * @param {GameState} state
 * @param {{ open: boolean, selectedId: number | null }} view
 * @param {(id: number) => void} onSelect
 */
export function drawAllyList(el, state, view, onSelect) {
  const title = document.createElement("div");
  title.style.color = THEME.muted;
  title.textContent = TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies);
  if (!view.open) { el.replaceChildren(title); return; }
  /** @type {HTMLElement[]} */
  const rows = [];
  for (const a of state.allies) {
    const stats = monsterStats(a);
    const row = document.createElement("div");
    row.textContent = TEXT.allyRow({ name: monsterName(a), level: a.level, hp: a.hp, maxHp: stats.hp, rank: rankOf(a.ivs) });
    row.style.cursor = "pointer";
    row.dataset.allyId = String(a.id);
    row.addEventListener("click", (e) => { e.stopPropagation(); onSelect(a.id); });
    rows.push(row);
    if (view.selectedId !== a.id) continue;
    const detail = document.createElement("div");
    Object.assign(detail.style, { whiteSpace: "pre", color: THEME.accent, paddingLeft: "1em" });
    detail.textContent = TEXT.allyDetail(stats, a.ivs, ivTotal(a.ivs)).join("\n");
    rows.push(detail);
  }
  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.textContent = TEXT.alliesEmpty;
    rows.push(empty);
  }
  el.replaceChildren(title, ...rows);
}

/**
 * 仲間に加わりたがっているときの確認（盤面の上に重ねる）。
 * @param {{ onAnswer: (accept: boolean) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState) => void }}
 */
export function createOfferDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "6px", padding: "10px 14px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "offer";
  const title = document.createElement("div");
  title.style.color = THEME.accent;
  const info = document.createElement("div");
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", gap: "8px" });
  const accept = button(TEXT.offerAccept, () => handlers.onAnswer(true));
  const decline = button(TEXT.offerDecline, () => handlers.onAnswer(false));
  buttons.append(accept, decline);
  element.append(title, info, buttons);
  element.addEventListener("click", (e) => e.stopPropagation());
  return {
    element,
    update(state) {
      const offer = state.status === "playing" ? state.offer : null;
      element.style.display = offer ? "flex" : "none";
      if (!offer) return;
      const m = { ...offer, id: 0, hp: 0, goal: null };
      title.textContent = TEXT.offerTitle(monsterName(m));
      info.textContent = TEXT.examine({ name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny }).slice(1).join("　");
    },
  };
}

/**
 * @param {string} label
 * @param {() => void} onClick
 * @returns {HTMLButtonElement}
 */
function button(label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  Object.assign(b.style, { font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, padding: "2px 8px", cursor: "pointer" });
  b.addEventListener("click", onClick);
  return b;
}
