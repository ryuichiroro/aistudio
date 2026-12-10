// 仲間の表示（GD 10・11 章）: HP の行、仲間一覧（どちらも選ぶとステータス画面）、加わりたがっているときの確認。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { RECRUIT } from "../data/rules.js";
import { monsterName, monsterStats } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { skillById } from "../data/skills.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 仲間の HP の 1 行（仲間がいなければ空）。名前をクリックするとその仲間を onSelect に渡す。
 * @param {HTMLElement} el
 * @param {GameState} state
 * @param {(id: number) => void} onSelect
 */
export function drawAllyBar(el, state, onSelect) {
  if (state.allies.length === 0) { el.replaceChildren(); return; }
  const label = document.createElement("span");
  label.textContent = TEXT.allyBarLabel;
  const items = state.allies.map((a) => {
    const item = document.createElement("span");
    item.textContent = TEXT.allyBarItem({ name: monsterName(a), hp: a.hp, maxHp: monsterStats(a).hp });
    Object.assign(item.style, { cursor: "pointer", marginLeft: "1em", textDecoration: "underline dotted" });
    item.dataset.allyId = String(a.id);
    item.addEventListener("click", (e) => { e.stopPropagation(); onSelect(a.id); });
    return item;
  });
  el.replaceChildren(label, ...items);
}

/**
 * 仲間一覧: 見出しは常に、一覧は開いているときだけ。行をクリックするとその仲間を onSelect に渡す。
 * @param {HTMLElement} el
 * @param {GameState} state
 * @param {boolean} open
 * @param {(id: number) => void} onSelect
 */
export function drawAllyList(el, state, open, onSelect) {
  const title = document.createElement("div");
  title.style.color = THEME.muted;
  title.textContent = TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies);
  if (!open) { el.replaceChildren(title); return; }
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
  }
  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.textContent = TEXT.alliesEmpty;
    rows.push(empty);
  }
  el.replaceChildren(title, ...rows);
}

/**
 * 仲間に加わりたがっているときの確認（盤面の上に重ねる）。満員なら「入れ替える」/「断る」。hidden なら出さない（比較画面を開いているとき）。
 * @param {{ onAnswer: (accept: boolean) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void }}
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
  const note = document.createElement("div");
  note.style.color = THEME.muted;
  const buttons = document.createElement("div");
  Object.assign(buttons.style, { display: "flex", gap: "8px" });
  const accept = button(TEXT.offerAccept, () => handlers.onAnswer(true));
  const decline = button(TEXT.offerDecline, () => handlers.onAnswer(false));
  buttons.append(accept, decline);
  element.append(title, info, note, buttons);
  element.addEventListener("click", (e) => e.stopPropagation());
  return {
    element,
    update(state, hidden) {
      const offer = state.status === "playing" && !hidden ? state.offer : null;
      element.style.display = offer ? "flex" : "none";
      if (!offer) return;
      const m = { ...offer, id: 0, hp: 0, goal: null, sleep: 0, scale: 1, home: null, ail: { sleep: 0, poison: 0, bind: 0 }, buff: null };
      title.textContent = TEXT.offerTitle(monsterName(m));
      const full = state.allies.length >= RECRUIT.maxAllies;
      accept.textContent = full ? TEXT.offerReplace : TEXT.offerAccept;
      note.textContent = full ? TEXT.offerFullNote : "";
      const skills = m.skills.map((s) => skillById(s.id).name);
      info.textContent = [...TEXT.examine({ name: monsterName(m), level: m.level, rank: rankOf(m.ivs), shiny: m.shiny, skills: [] }).slice(1, 4), TEXT.offerSkills(skills)].join("　");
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
