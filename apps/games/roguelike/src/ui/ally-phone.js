// スマホの仲間欄（GD 226 章）: 同じ幅の 3 列のカード。1 枚は、絵と名前・Lv と HP・作戦のボタンだけ。技はステータス画面で見る。描画のみ。
import { isFusePeak } from "../core/fuse.js";
import { allyPower } from "../core/effective.js";
import { monsterName } from "../core/monster.js";
import { ALLY_DANGER_TEXT } from "../data/ally-danger.js";
import { BADGE_COLORS, CARD_TEXT } from "../data/monster-card.js";
import { PHONE_ALLY as P, PHONE_ALLY_TEXT as T } from "../data/panel.js";
import { RECRUIT } from "../data/rules.js";
import { TACTIC_NAMES, TACTIC_TEXT } from "../data/tactic-text.js";
import { HP_DANGER_RATIO, TEXT, THEME } from "../data/view.js";
import { createOrderButton, createOrderFocus, markOrderCard, orderGuide } from "./ally-order.js";
import { createButton } from "./button.js";
import { numText } from "./num-text.js";
import { phrases } from "./phrase.js";
import { createEffectChip, effectTip, unitEffects } from "./effects.js";
import { allyPortrait } from "./monster-portrait.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/monster.js").Ally} Ally */

/**
 * スマホの仲間欄。カードの作戦のボタンのほかの所を押すと onSelect。解放後だけ、「全員」の横に「順番」を 1 つ出す。中身が変わったときだけ作り直す。
 * @param {(id: number) => void} onSelect
 * @param {(id: number | null) => void} onTactic 作戦を切り替える（null は全員）
 * @param {import("./ally-order.js").OrderHandlers} onOrder 順番を並べる間（GD 248 章）は、カードのどこを押しても onSelect ではなく press に渡す
 * @param {import("@kit/tooltip").Tooltip} tooltip 一時的な効果の説明
 * @returns {{ element: HTMLElement, update: (state: GameState, selected: boolean, order: import("./ally-order.js").OrderView) => void }}
 */
export function createPhoneAllies(onSelect, onTactic, onOrder, tooltip) {
  const element = document.createElement("div");
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", flexWrap: "wrap", alignItems: "center", gap: P.gap, fontSize: P.fontSize });
  const hint = document.createElement("div");
  Object.assign(hint.style, { flex: "1 1 0", minWidth: P.hintMin });
  const reasonAt = document.createElement("div");
  const focus = createOrderFocus(element);
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: `repeat(${RECRUIT.maxAllies}, minmax(0, 1fr))`, gap: P.gap, marginTop: P.gap, outlineOffset: "-1px", fontSize: P.fontSize, lineHeight: P.lineHeight });
  element.append(head, reasonAt, list);
  let shownHead = "", shownList = "";
  return {
    element,
    update(state, selected, order) {
      const { allies } = state;
      const { picked } = order;
      focus.keep();
      hint.textContent = orderGuide(order) ?? T.hint;
      hint.style.color = picked ? THEME.accent : THEME.muted;
      hint.setAttribute("aria-live", picked ? "polite" : "off");
      const headKey = JSON.stringify([order.status, picked !== null, allies[0]?.tactic]);
      if (headKey !== shownHead) {
        shownHead = headKey;
        const all = allies.length > 0 ? tapButton(TACTIC_TEXT.allButton(TACTIC_NAMES[allies[0].tactic].short), () => onTactic(null)) : null;
        if (all && picked) all.style.visibility = "hidden";
        const swap = allies.length > 0 ? createOrderButton(order, onOrder.toggle) : null;
        if (swap) asTapTarget(swap.button);
        head.style.display = allies.length > 0 ? "flex" : "none";
        head.replaceChildren(hint, ...(swap ? [swap.button] : []), ...(all ? [all] : []));
        reasonAt.replaceChildren(...(swap ? [swap.reason] : []));
      }
      drawCards(state, selected, picked);
      focus.restore(order);
    },
  };
  /** @param {GameState} state @param {boolean} selected @param {readonly number[] | null} picked 並べる間に押した順 */
  function drawCards(state, selected, picked) {
    const { allies } = state;
    const rows = allies.map((a) => ({ a, maxHp: allyPower(a).hp, effects: unitEffects(state, a) }));
    const listKey = JSON.stringify([selected, picked, rows.map(({ a, maxHp, effects }) => [a.id, monsterName(a), a.level, a.hp, maxHp, a.species, a.shiny, a.fuse, a.tactic, a.warned, effects])]);
    if (listKey === shownList) return;
    shownList = listKey;
    list.style.outline = selected ? `1px solid ${THEME.accent}` : "none";
    if (rows.length === 0) {
      const empty = document.createElement("div");
      empty.style.gridColumn = "1 / -1";
      empty.textContent = TEXT.alliesEmpty;
      list.replaceChildren(empty);
      return;
    }
    list.replaceChildren(...rows.map(({ a, maxHp, effects }) => card(a, maxHp, effects.map((e) => {
      const chip = createEffectChip(e);
      Object.assign(chip.style, { padding: P.chipPadding, fontSize: P.fontSize });
      tooltip.attach(chip, () => phrases(effectTip(e)), { keepWords: true });
      return chip;
    }), picked, picked ? onOrder.press : onSelect, onTactic)));
  }
}

/**
 * 仲間 1 体のカード。
 * @param {Ally} a @param {number} maxHp @param {HTMLElement[]} chips 一時的な効果の札 @param {readonly number[] | null} picked 順番を並べる間に押した順（並べていなければ null）
 * @param {(id: number) => void} onSelect @param {(id: number) => void} onTactic
 * @returns {HTMLElement}
 */
function card(a, maxHp, chips, picked, onSelect, onTactic) {
  const el = document.createElement("div");
  el.dataset.allyId = String(a.id);
  el.dataset.choiceSound = "confirm";
  Object.assign(el.style, {
    display: "flex", flexDirection: "column", gap: P.rowGap, padding: P.padding, minWidth: "0", boxSizing: "border-box", cursor: "pointer",
    background: THEME.panel, border: `1px solid ${a.warned ? THEME.danger : THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const select = document.createElement("div");
  select.setAttribute("role", "button");
  select.setAttribute("aria-label", `${a.warned ? ALLY_DANGER_TEXT.mark : ""}${monsterName(a)}`);
  select.tabIndex = 0;
  Object.assign(select.style, { display: "flex", flexDirection: "column", gap: P.rowGap, flex: "1", minWidth: "0" });
  const top = row({ alignItems: "flex-start", gap: P.gap, flex: "1" });
  const name = document.createElement("div");
  name.dataset.name = "";
  Object.assign(name.style, { flex: `1 1 ${P.nameMin}`, minWidth: "0", overflowWrap: "anywhere", color: THEME.strong, fontWeight: "bold" });
  if (isFusePeak(a)) name.style.color = BADGE_COLORS.peak;
  if (a.warned) name.append(text(ALLY_DANGER_TEXT.mark, { color: THEME.danger, fontWeight: "bold" }, "danger"));
  name.append(text(isFusePeak(a) ? TEXT.titledName(CARD_TEXT.badges.peak, monsterName(a)) : monsterName(a)));
  const portrait = allyPortrait(a, P.spriteScale);
  top.append(portrait, name);
  const numbers = row({ justifyContent: "space-between", columnGap: P.gap }); // とても狭いとき（8 方向パッドを出したとき）だけ 2 行に折り返す
  numbers.append(numText(T.level(a.level)), numText(T.hp(a.hp, maxHp)));
  const bar = document.createElement("div");
  Object.assign(bar.style, { height: `${P.barHeight}px`, background: THEME.border, borderRadius: "2px", overflow: "hidden" });
  const fill = document.createElement("div");
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, a.hp / maxHp)) : 0;
  Object.assign(fill.style, { height: "100%", width: `${Math.round(ratio * 100)}%`, background: ratio <= HP_DANGER_RATIO ? THEME.danger : THEME.success });
  bar.append(fill);
  select.append(top, numbers, bar);
  if (chips.length > 0) {
    const effects = row({ gap: P.rowGap });
    effects.append(...chips);
    select.append(effects);
  }
  const tactic = tapButton(TACTIC_NAMES[a.tactic].short, () => onTactic(a.id));
  tactic.setAttribute("aria-label", TACTIC_TEXT.cardTip(TACTIC_NAMES[a.tactic].name));
  Object.assign(tactic.style, { width: "100%", minWidth: "0" });
  if (picked) { tactic.style.visibility = "hidden"; markOrderCard({ card: el, target: select, portrait }, { id: a.id, name: monsterName(a) }, picked, true); } // 隠した所を押すと、カードを押したことになる
  el.append(select, tactic);
  el.addEventListener("click", (e) => { e.stopPropagation(); onSelect(a.id); });
  return el;
}

/** 折り返せる横並び @param {Partial<CSSStyleDeclaration>} style @returns {HTMLElement} */
function row(style) {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", minWidth: "0", ...style });
  return el;
}

/** @param {string} content @param {Partial<CSSStyleDeclaration>} [style] @param {string} [mark] 印の種類（data-mark） @returns {HTMLElement} */
function text(content, style = {}, mark) {
  const el = document.createElement("span");
  el.textContent = content;
  if (mark) el.dataset.mark = mark;
  Object.assign(el.style, style);
  return el;
}

/** 作戦のボタン（押してもカードのクリックにはしない） @param {string} label @param {() => void} onClick @returns {HTMLButtonElement} */
function tapButton(label, onClick) {
  return asTapTarget(createButton(label, (e) => { e.stopPropagation(); onClick(); }, { sound: "cursor" }));
}

/** 指で押せる大きさにする @template {HTMLElement} T @param {T} b @returns {T} */
function asTapTarget(b) {
  Object.assign(b.style, { flex: "none", minHeight: `${P.tapHeight}px`, padding: P.tapPadding, fontSize: P.fontSize });
  return b;
}
