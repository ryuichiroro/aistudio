// 仲間の表示（GD 10・11・17・37 章）: 仲間のカード（選ぶとステータス画面）。描画のみ。加わりたがっているときの窓は offer.js。
import { createButton } from "./button.js";
import { numText } from "./num-text.js";
import { FOCUS_ROOM } from "../data/design.js";
import { speciesById } from "../data/monsters.js";
import { skillDesc } from "../data/skill-desc.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { ALLY_NEWS_MS } from "../data/play-text.js";
import { createEffectChip, effectTip, unitEffects } from "./effects.js";
import { createOrderButton, createOrderFocus, markOrderCard, orderGuide } from "./ally-order.js";
import { BADGE_COLORS, CARD_TEXT } from "../data/monster-card.js";
import { isFusePeak } from "../core/fuse.js";
import { ALLY_SKILLS, PANEL } from "../data/panel.js";
import { keysShown, plainText, setKeyText } from "./key-text.js";
import { phrases } from "./phrase.js";
import { allyNews } from "./play-text.js";
import { THEME, TEXT, ALLY_CARD, HP_DANGER_RATIO } from "../data/view.js";
import { ALLY_DANGER_TEXT } from "../data/ally-danger.js";
import { allyPower } from "../core/effective.js";
import { allyPortrait } from "./monster-portrait.js";
import { RECRUIT } from "../data/rules.js";
import { monsterName } from "../core/monster.js";
import { slotSkill } from "../core/skills.js";
import { TACTIC_NAMES, TACTIC_TEXT } from "../data/tactic-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 仲間のカード（GD 17.1）: 見出しと、1 体ずつドット絵・名前・Lv・HP バー・スキル。常に出す。selected（P キー）なら見出しを強調する。
 * カードをクリックするとその仲間を onSelect に渡す。カードの作戦のボタンと見出しの「全員」のボタンは onTactic に渡す（GD 26.6）。中身が変わったときだけ作り直す。
 * レベルが上がった仲間のカードには、上がった能力を ALLY_NEWS_MS の間だけ短く出す（GD 35.1。消えるときに自分で描き直す）。
 * @param {(id: number) => void} onSelect
 * @param {(id: number | null) => void} onTactic 作戦を切り替える（null は全員）
 * 解放後だけ、「全員」の横に「順番」を 1 つ出す（GD 228 章）。
 * 順番を並べる間（GD 248 章）は、カードのどこを押しても onSelect ではなく onOrder.press に渡す。
 * @param {import("./ally-order.js").OrderHandlers} onOrder
 * @param {import("@kit/tooltip").Tooltip} tooltip 一時的な効果とスキルの説明
 * @returns {{ element: HTMLElement, update: (state: GameState, selected: boolean, titled: boolean, order: import("./ally-order.js").OrderView) => void }} titled は見出しを出すか（タブのときはタブが見出しになる）
 */
export function createAllyCards(onSelect, onTactic, onOrder, tooltip) {
  const element = document.createElement("div");
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", alignItems: "center", gap: "6px", position: "sticky", top: `-${FOCUS_ROOM}`, margin: `-${FOCUS_ROOM} 0 -2px`, background: THEME.background, boxShadow: `0 -${FOCUS_ROOM} ${THEME.background}` }); // 影は、送った中身が見出しの上のすき間に出ないように。ボタンの高さは欄の上下のすき間に逃がし、欄を高くしない
  const title = document.createElement("div");
  title.style.flex = "1";
  head.className = "tap"; // 「全員」のボタンの押せる範囲が、下のカードに重ならない高さ
  const all = smallButton("", () => onTactic(null));
  const orderAt = document.createElement("div");
  const reasonAt = document.createElement("div");
  const focus = createOrderFocus(element);
  head.append(title, orderAt, all);
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${PANEL.allyMinWidth}px), 1fr))`, gap: ALLY_CARD.gap, marginTop: "2px", outlineOffset: "-1px" });
  element.append(head, reasonAt, list);
  let shown = "", shownOrder = "";
  /** 仲間の id → 危ない知らせかレベルアップの文と、消す時刻 @type {Map<number, { text: string, until: number, danger: boolean }>} */
  const news = new Map();
  /** @type {GameState | null} */
  let last = null;
  let lastSelected = false;
  let lastTitled = true;
  /** @type {import("./ally-order.js").OrderView} */
  let lastOrder = { status: "locked", picked: null, returned: false };
  const self = {
    element,
    /** @param {GameState} state @param {boolean} selected @param {boolean} titled @param {typeof lastOrder} order */
    update(state, selected, titled, order) {
      const now = performance.now();
      if (last && state !== last) { // 最初の描画（途中セーブの再開）では出さない
        for (const a of state.allies) {
          const danger = state.events.some((e) => e.kind === "allyDanger" && e.id === a.id);
          const text = danger ? ALLY_DANGER_TEXT.card : allyNews(state.events, a.id);
          if (text) { news.set(a.id, { text, until: now + ALLY_NEWS_MS, danger }); setTimeout(() => { if (last) self.update(last, lastSelected, lastTitled, lastOrder); }, ALLY_NEWS_MS + 50); }
        }
      }
      last = state;
      lastSelected = selected;
      lastTitled = titled;
      lastOrder = order;
      for (const [id, n] of news) if (n.until <= now) news.delete(id);
      const { picked } = order;
      setKeyText(title, orderGuide(order) ?? TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies));
      title.setAttribute("aria-live", picked ? "polite" : "off");
      title.style.visibility = titled || picked ? "visible" : "hidden";
      all.title = plainText(TACTIC_TEXT.allTip, keysShown(element));
      title.style.color = selected || picked ? THEME.accent : THEME.muted;
      all.style.visibility = picked ? "hidden" : "visible";
      all.style.display = state.allies.length > 0 ? "inline-block" : "none";
      if (state.allies.length > 0) all.textContent = TACTIC_TEXT.allButton(TACTIC_NAMES[state.allies[0].tactic].short);
      focus.keep();
      const orderKey = JSON.stringify([order.status, picked !== null, state.allies.length > 0]);
      if (orderKey !== shownOrder) {
        shownOrder = orderKey;
        const swap = state.allies.length > 0 ? createOrderButton(order, onOrder.toggle) : null;
        orderAt.replaceChildren(...(swap ? [swap.button] : []));
        reasonAt.replaceChildren(...(swap ? [swap.reason] : []));
      }
      drawCards(state, selected, picked);
      focus.restore(order);
    },
  };
  /** @param {GameState} state @param {boolean} selected @param {readonly number[] | null} picked 並べる間に押した順 */
  function drawCards(state, selected, picked) {
    const rows = state.allies.map((a) => ({ a, name: isFusePeak(a) ? TEXT.titledName(CARD_TEXT.badges.peak, monsterName(a)) : monsterName(a), maxHp: allyPower(a).hp, effects: unitEffects(state, a) }));
    const key = JSON.stringify([selected, picked, rows.map((r) => [r.a.id, r.name, r.a.level, r.a.hp, r.maxHp, r.a.species, r.a.shiny, r.a.tactic, r.a.skills, r.a.useSkills, r.a.warned, news.get(r.a.id)?.text, r.effects])]);
    if (key === shown) return;
    shown = key;
    list.style.outline = selected ? `1px solid ${THEME.accent}` : "none";
    if (rows.length === 0) {
      const empty = document.createElement("div");
      empty.textContent = TEXT.alliesEmpty;
      list.replaceChildren(empty);
      return;
    }
    list.replaceChildren(...rows.map(({ a, name, maxHp, effects }, i) => {
      const chips = effects.map((e) => { // 一時的な効果の札（GD 62 章）
        const chip = createEffectChip(e);
        chip.style.padding = ALLY_CARD.chipPadding;
        tooltip.attach(chip, () => phrases(effectTip(e)), { keepWords: true });
        return chip;
      });
      return card(a, `${selected ? `{${i + 1}. }` : ""}${a.warned ? ALLY_DANGER_TEXT.mark : ""}${name}`, maxHp, news.get(a.id) ?? null, chips, skillChips(a, tooltip), picked, picked ? onOrder.press : onSelect, onTactic);
    }));
  }
  return self;
}

/**
 * 仲間 1 体のカード。
 * @param {import("../core/monster.js").Ally} a
 * @param {string} name
 * @param {number} maxHp
 * @param {{ text: string, danger: boolean } | null} note 危ない知らせか、レベルアップの短い文
 * @param {HTMLElement[]} chips 一時的な効果の札
 * @param {HTMLElement} skills スキルの札の列
 * @param {readonly number[] | null} picked 順番を並べる間に押した順（並べていなければ null）
 * @param {(id: number) => void} onSelect
 * @param {(id: number) => void} onTactic
 * @returns {HTMLElement}
 */
function card(a, name, maxHp, note, chips, skills, picked, onSelect, onTactic) {
  const el = document.createElement("div");
  el.dataset.allyId = String(a.id);
  el.dataset.choiceSound = "confirm";
  Object.assign(el.style, {
    display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px", padding: ALLY_CARD.padding, lineHeight: ALLY_CARD.lineHeight, minWidth: "0", cursor: "pointer",
    background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`,
  });
  const body = document.createElement("div");
  Object.assign(body.style, { flex: "1", minWidth: "0" });
  const top = document.createElement("div"); // 名前・Lv・HP を 1 行に。入らなければ数字を次の行へ折り返す（HP の数字は省略しない。GD 37.2・106 章）
  Object.assign(top.style, { display: "flex", flexWrap: "wrap", columnGap: "0.6em", whiteSpace: "nowrap", fontSize: ALLY_CARD.fontSize });
  const text = document.createElement("div");
  text.dataset.name = "";
  Object.assign(text.style, { flex: `1 1 ${ALLY_CARD.nameWidth}`, minWidth: "0", overflow: "hidden", textOverflow: "ellipsis", color: THEME.strong, fontWeight: "bold" });
  if (isFusePeak(a)) text.style.color = BADGE_COLORS.peak;
  setKeyText(text, name);
  top.append(text, ...[TEXT.allyCardLevel(a.level), TEXT.allyCardHp(a.hp, maxHp)].map((t) => numText(t)));
  const bar = document.createElement("div");
  Object.assign(bar.style, { height: `${ALLY_CARD.barHeight}px`, background: THEME.border, borderRadius: "2px", overflow: "hidden", marginTop: "2px" });
  const fill = document.createElement("div");
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, a.hp / maxHp)) : 0;
  Object.assign(fill.style, { height: "100%", width: `${Math.round(ratio * 100)}%`, background: ratio <= HP_DANGER_RATIO ? THEME.danger : THEME.success });
  bar.append(fill);
  skills.prepend(...chips); // 一時的な効果はスキルの札と同じ列の先頭に
  body.append(top, bar, skills);
  if (note) {
    const el = document.createElement("div");
    el.textContent = note.text;
    Object.assign(el.style, { color: note.danger ? THEME.danger : THEME.success, fontSize: "0.8em", marginTop: "2px" });
    body.append(el);
  }
  const tactic = smallButton(TACTIC_NAMES[a.tactic].short, () => onTactic(a.id));
  tactic.title = TACTIC_TEXT.cardTip(TACTIC_NAMES[a.tactic].name);
  tactic.style.flex = "none";
  const select = document.createElement("div");
  select.setAttribute("role", "button");
  select.setAttribute("aria-label", monsterName(a));
  select.tabIndex = 0;
  select.className = "tap-card";
  Object.assign(select.style, { display: "flex", alignItems: "center", gap: "6px", flex: "1", minWidth: "0" });
  const portrait = allyPortrait(a, ALLY_CARD.spriteScale);
  select.append(portrait, body);
  if (picked) { tactic.style.visibility = "hidden"; markOrderCard({ card: el, target: select, portrait }, { id: a.id, name: monsterName(a) }, picked); } // 隠した所を押すと、カードを押したことになる
  el.append(select, tactic);
  el.addEventListener("click", (e) => { e.stopPropagation(); onSelect(a.id); });
  return el;
}

/**
 * 覚えているスキルの札（GD 81 章）。クールタイム中は残りのターンを付けて暗くし、スキルを使わない仲間の札は薄くする。乗せる・長押しで説明。
 * @param {import("../core/monster.js").Ally} a
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @returns {HTMLElement}
 */
function skillChips(a, tooltip) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "2px 3px", marginTop: "2px", fontSize: ALLY_SKILLS.fontSize });
  const { talent } = speciesById(a.species);
  if (talent) { // 特性はスキルの前に、色を変えて出す（GD 86 章）
    const { name, desc } = TALENTS[talent];
    const chip = document.createElement("span");
    chip.textContent = TALENT_TEXT.chip(name);
    Object.assign(chip.style, { padding: "0 3px", whiteSpace: "nowrap", border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`, color: THEME.accent });
    tooltip.attach(chip, () => phrases(TALENT_TEXT.tip(name, desc)), { keepWords: true });
    row.append(chip);
  }
  row.append(...a.skills.map((s) => {
    const skill = slotSkill(s);
    const chip = document.createElement("span");
    chip.textContent = CARD_TEXT.skillName(skill.name, s.cd);
    Object.assign(chip.style, { padding: "0 3px", whiteSpace: "nowrap", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, color: s.cd > 0 ? THEME.disabled : THEME.text });
    tooltip.attach(chip, () => phrases(CARD_TEXT.skillTip(skill.name, skillDesc(skill), s.cd)), { keepWords: true });
    return chip;
  }));
  if (!a.useSkills) for (const chip of row.children) /** @type {HTMLElement} */ (chip).style.opacity = ALLY_SKILLS.offOpacity; // 効果の札は薄くしない
  return row;
}

/**
 * 作戦の小さなボタン（押してもカードのクリックにはしない）。
 * @param {string} label
 * @param {() => void} onClick
 * @returns {HTMLButtonElement}
 */
function smallButton(label, onClick) {
  return createButton(label, (e) => { e.stopPropagation(); onClick(); }, { kind: "small", sound: "cursor" });
}
