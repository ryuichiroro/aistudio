// 仲間の表示（GD 10・11・17 章）: HP の行、仲間のカード（どちらも選ぶとステータス画面）、加わりたがっているときの確認。描画のみ。
import { createSpriteCanvas } from "@kit/pixel";
import { ALLY_NEWS_MS } from "../data/play-text.js";
import { allyNews } from "./play-text.js";
import { THEME, TEXT, LAYOUT, ALLY_CARD, HP_DANGER_RATIO } from "../data/view.js";
import { MONSTER_SPRITES } from "../data/sprites/index.js";
import { allyPower } from "../core/effective.js";
import { makePixelated } from "./sprite-cache.js";
import { RECRUIT } from "../data/rules.js";
import { monsterName, monsterStats } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { skillById } from "../data/skills.js";
import { TACTIC_NAMES, TACTIC_TEXT } from "../data/messages.js";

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
 * 仲間のカード（GD 17.1）: 見出しと、1 体ずつドット絵・名前・Lv・HP バー。常に出す。selected（P キー）なら見出しを強調する。
 * カードをクリックするとその仲間を onSelect に渡す。カードの作戦のボタンと見出しの「全員」のボタンは onTactic に渡す（GD 26.6）。中身が変わったときだけ作り直す。
 * レベルが上がった仲間のカードには、上がった能力を ALLY_NEWS_MS の間だけ短く出す（GD 35.1。消えるときに自分で描き直す）。
 * @param {(id: number) => void} onSelect
 * @param {(id: number | null) => void} onTactic 作戦を切り替える（null は全員）
 * @returns {{ element: HTMLElement, update: (state: GameState, selected: boolean) => void }}
 */
export function createAllyCards(onSelect, onTactic) {
  const element = document.createElement("div");
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", alignItems: "center", gap: "6px" });
  const title = document.createElement("div");
  title.style.flex = "1";
  const all = smallButton("", () => onTactic(null));
  all.title = TACTIC_TEXT.allTip;
  head.append(title, all);
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${LAYOUT.slotMinWidth}px, 1fr))`, gap: "4px", marginTop: "2px" });
  element.append(head, list);
  let shown = "";
  /** 仲間の id → レベルアップの文と、消す時刻 @type {Map<number, { text: string, until: number }>} */
  const news = new Map();
  /** @type {GameState | null} */
  let last = null;
  let lastSelected = false;
  const self = {
    element,
    /** @param {GameState} state @param {boolean} selected */
    update(state, selected) {
      const now = performance.now();
      if (last && state !== last) { // 最初の描画（途中セーブの再開）では出さない
        for (const a of state.allies) {
          const text = allyNews(state.events, a.id);
          if (text) { news.set(a.id, { text, until: now + ALLY_NEWS_MS }); setTimeout(() => { if (last) self.update(last, lastSelected); }, ALLY_NEWS_MS + 50); }
        }
      }
      last = state;
      lastSelected = selected;
      for (const [id, n] of news) if (n.until <= now) news.delete(id);
      title.textContent = TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies);
      title.style.color = selected ? THEME.accent : THEME.muted;
      all.style.display = state.allies.length > 0 ? "inline-block" : "none";
      if (state.allies.length > 0) all.textContent = TACTIC_TEXT.allButton(TACTIC_NAMES[state.allies[0].tactic].short);
      const rows = state.allies.map((a) => ({ a, name: monsterName(a), maxHp: allyPower(a).hp }));
      const key = JSON.stringify([selected, rows.map((r) => [r.a.id, r.name, r.a.level, r.a.hp, r.maxHp, r.a.species, r.a.shiny, r.a.tactic, news.get(r.a.id)?.text])]);
      if (key === shown) return;
      shown = key;
      list.style.outline = selected ? `1px solid ${THEME.accent}` : "none";
      if (rows.length === 0) {
        const empty = document.createElement("div");
        empty.textContent = TEXT.alliesEmpty;
        list.replaceChildren(empty);
        return;
      }
      list.replaceChildren(...rows.map(({ a, name, maxHp }, i) => card(a, selected ? `${i + 1}. ${name}` : name, maxHp, news.get(a.id)?.text ?? "", onSelect, onTactic)));
    },
  };
  return self;
}

/**
 * 仲間 1 体のカード。
 * @param {import("../core/monster.js").Ally} a
 * @param {string} name
 * @param {number} maxHp
 * @param {string} note レベルアップの短い文（なければ空）
 * @param {(id: number) => void} onSelect
 * @param {(id: number) => void} onTactic
 * @returns {HTMLElement}
 */
function card(a, name, maxHp, note, onSelect, onTactic) {
  const el = document.createElement("div");
  el.dataset.allyId = String(a.id);
  Object.assign(el.style, {
    display: "flex", alignItems: "center", gap: "6px", padding: "3px 5px", minWidth: "0", cursor: "pointer",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const sprite = MONSTER_SPRITES[a.species];
  const icon = createSpriteCanvas(sprite.frames[0], a.shiny ? sprite.shinyPalette : sprite.palette, ALLY_CARD.spriteScale);
  makePixelated(icon);
  icon.style.flex = "none";
  const body = document.createElement("div");
  Object.assign(body.style, { flex: "1", minWidth: "0" });
  const text = document.createElement("div");
  Object.assign(text.style, { whiteSpace: "pre", overflow: "hidden", textOverflow: "ellipsis", fontSize: "0.9em" });
  text.textContent = TEXT.allyCard({ name, level: a.level, hp: a.hp, maxHp });
  const bar = document.createElement("div");
  Object.assign(bar.style, { height: `${ALLY_CARD.barHeight}px`, background: THEME.border, borderRadius: "2px", overflow: "hidden", marginTop: "2px" });
  const fill = document.createElement("div");
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, a.hp / maxHp)) : 0;
  Object.assign(fill.style, { height: "100%", width: `${Math.round(ratio * 100)}%`, background: ratio <= HP_DANGER_RATIO ? THEME.danger : THEME.success });
  bar.append(fill);
  body.append(text, bar);
  if (note) {
    const el = document.createElement("div");
    el.textContent = note;
    Object.assign(el.style, { color: THEME.success, fontSize: "0.8em", marginTop: "2px" });
    body.append(el);
  }
  const tactic = smallButton(TACTIC_NAMES[a.tactic].short, () => onTactic(a.id));
  tactic.title = TACTIC_TEXT.cardTip(TACTIC_NAMES[a.tactic].name);
  tactic.style.flex = "none";
  el.append(icon, body, tactic);
  el.addEventListener("click", (e) => { e.stopPropagation(); onSelect(a.id); });
  return el;
}

/**
 * 作戦の小さなボタン（押してもカードのクリックにはしない）。
 * @param {string} label
 * @param {() => void} onClick
 * @returns {HTMLButtonElement}
 */
function smallButton(label, onClick) {
  const b = button(label, onClick);
  Object.assign(b.style, { fontSize: "0.8em", padding: "1px 6px", borderRadius: `${THEME.radius}px` });
  b.addEventListener("click", (e) => e.stopPropagation());
  return b;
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
