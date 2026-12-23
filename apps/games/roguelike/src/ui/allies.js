// 仲間の表示（GD 10・11・17・37 章）: 仲間のカード（選ぶとステータス画面）、加わりたがっているときの確認。描画のみ。
import { BOSS_RECRUIT_TEXT } from "../data/boss-recruit.js";
import { speciesById } from "../data/monsters.js";
import { TALENTS, TALENT_TEXT } from "../data/talents.js";
import { ALLY_NEWS_MS } from "../data/play-text.js";
import { createEffectChip, effectTip, unitEffects } from "./effects.js";
import { createPartyOrder, focusedAllyOrder, restoreAllyOrderFocus } from "./ally-order.js";
import { BADGE_COLORS, CARD_TEXT } from "../data/monster-card.js";
import { isFusePeak } from "../core/fuse.js";
import { ALLY_SKILLS, PANEL } from "../data/panel.js";
import { keysShown, plainText, setKeyText } from "./key-text.js";
import { allyNews } from "./play-text.js";
import { THEME, TEXT, ALLY_CARD, HP_DANGER_RATIO } from "../data/view.js";
import { ALLY_DANGER_TEXT } from "../data/ally-danger.js";
import { allyBoost } from "../core/allies.js";
import { allyPower } from "../core/effective.js";
import { allyPortrait } from "./monster-portrait.js";
import { RECRUIT } from "../data/rules.js";
import { monsterName } from "../core/monster.js";
import { rankOf } from "../core/stats.js";
import { skillById } from "../data/skills.js";
import { slotSkill } from "../core/skills.js";
import { FUSE, FUSE_TEXT } from "../data/fuse.js";
import { TACTIC_NAMES, TACTIC_TEXT } from "../data/tactic-text.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 仲間のカード（GD 17.1）: 見出しと、1 体ずつドット絵・名前・Lv・HP バー・スキル。常に出す。selected（P キー）なら見出しを強調する。
 * カードをクリックするとその仲間を onSelect に渡す。カードの作戦のボタンと見出しの「全員」のボタンは onTactic に渡す（GD 26.6）。中身が変わったときだけ作り直す。
 * レベルが上がった仲間のカードには、上がった能力を ALLY_NEWS_MS の間だけ短く出す（GD 35.1。消えるときに自分で描き直す）。
 * @param {(id: number) => void} onSelect
 * @param {(id: number | null) => void} onTactic 作戦を切り替える（null は全員）
 * 解放後だけ、「全員」の横に「順番」を 1 つ出す（GD 228 章）。
 * @param {(id: number, target: number) => void} onOrder 2 体を入れ替える
 * @param {import("@kit/tooltip").Tooltip} tooltip 一時的な効果とスキルの説明
 * @returns {{ element: HTMLElement, update: (state: GameState, selected: boolean, titled: boolean, order: import("../core/ally-order.js").AllyOrderStatus) => void }} titled は見出しを出すか（タブのときはタブが見出しになる）
 */
export function createAllyCards(onSelect, onTactic, onOrder, tooltip) {
  const element = document.createElement("div");
  const head = document.createElement("div");
  Object.assign(head.style, { display: "flex", alignItems: "center", gap: "6px", position: "sticky", top: "0", background: THEME.background });
  const title = document.createElement("div");
  title.style.flex = "1";
  const all = smallButton("", () => onTactic(null));
  const orderAt = document.createElement("div");
  const choices = document.createElement("div");
  head.append(title, orderAt, all);
  const list = document.createElement("div");
  Object.assign(list.style, { display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${PANEL.allyMinWidth}px), 1fr))`, gap: ALLY_CARD.gap, marginTop: "2px", outlineOffset: "-1px" });
  element.append(head, choices, list);
  let shown = "", shownOrder = "";
  /** 仲間の id → 危ない知らせかレベルアップの文と、消す時刻 @type {Map<number, { text: string, until: number, danger: boolean }>} */
  const news = new Map();
  /** @type {GameState | null} */
  let last = null;
  let lastSelected = false;
  let lastTitled = true;
  /** @type {import("../core/ally-order.js").AllyOrderStatus} */
  let lastOrder = "locked";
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
      setKeyText(title, TEXT.alliesTitle(state.allies.length, RECRUIT.maxAllies));
      title.style.visibility = titled ? "visible" : "hidden";
      all.title = plainText(TACTIC_TEXT.allTip, keysShown(element));
      title.style.color = selected ? THEME.accent : THEME.muted;
      all.style.display = state.allies.length > 0 ? "inline-block" : "none";
      if (state.allies.length > 0) all.textContent = TACTIC_TEXT.allButton(TACTIC_NAMES[state.allies[0].tactic].short);
      const orderKey = JSON.stringify([order, state.allies.map((a) => [a.id, monsterName(a)])]);
      if (orderKey !== shownOrder) {
        shownOrder = orderKey;
        const focused = head.contains(document.activeElement) || choices.contains(document.activeElement) ? focusedAllyOrder() : undefined;
        const party = state.allies.length > 0 ? createPartyOrder(order, state.allies.map((a) => ({ id: a.id, name: monsterName(a) })), onOrder) : null;
        if (party) Object.assign(party.button.style, { minHeight: "0", font: "inherit", fontSize: "0.8em", padding: "1px 6px" }); // 「全員」と同じ大きさ
        if (party) for (const b of party.choices.querySelectorAll("button")) Object.assign(b.style, { minHeight: "0", fontSize: "0.9em", padding: "4px 8px" }); // 開いても仲間のカードが見えるように
        orderAt.replaceChildren(...(party ? [party.button] : []));
        choices.replaceChildren(...(party ? [party.choices] : []));
        restoreAllyOrderFocus(head, focused);
      }
      const rows = state.allies.map((a) => ({ a, name: isFusePeak(a) ? TEXT.titledName(CARD_TEXT.badges.peak, monsterName(a)) : monsterName(a), maxHp: allyPower(a).hp, effects: unitEffects(state, a) }));
      const key = JSON.stringify([selected, rows.map((r) => [r.a.id, r.name, r.a.level, r.a.hp, r.maxHp, r.a.species, r.a.shiny, r.a.tactic, r.a.skills, r.a.useSkills, r.a.warned, news.get(r.a.id)?.text, r.effects])]);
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
          tooltip.attach(chip, () => effectTip(e));
          return chip;
        });
        return card(a, `${selected ? `{${i + 1}. }` : ""}${a.warned ? ALLY_DANGER_TEXT.mark : ""}${name}`, maxHp, news.get(a.id) ?? null, chips, skillChips(a, tooltip), onSelect, onTactic);
      }));
    },
  };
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
 * @param {(id: number) => void} onSelect
 * @param {(id: number) => void} onTactic
 * @returns {HTMLElement}
 */
function card(a, name, maxHp, note, chips, skills, onSelect, onTactic) {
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
  Object.assign(text.style, { flex: `1 1 ${ALLY_CARD.nameWidth}`, minWidth: "0", overflow: "hidden", textOverflow: "ellipsis" });
  if (isFusePeak(a)) text.style.color = BADGE_COLORS.peak;
  setKeyText(text, name);
  top.append(text, ...[TEXT.allyCardLevel(a.level), TEXT.allyCardHp(a.hp, maxHp)].map((t) => { const s = document.createElement("span"); s.textContent = t; return s; }));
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
  Object.assign(select.style, { display: "flex", alignItems: "center", gap: "6px", flex: "1", minWidth: "0" });
  select.append(allyPortrait(a, ALLY_CARD.spriteScale), body);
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
    tooltip.attach(chip, () => TALENT_TEXT.tip(name, desc));
    row.append(chip);
  }
  row.append(...a.skills.map((s) => {
    const skill = slotSkill(s);
    const chip = document.createElement("span");
    chip.textContent = CARD_TEXT.skillName(skill.name, s.cd);
    Object.assign(chip.style, { padding: "0 3px", whiteSpace: "nowrap", border: `1px solid ${THEME.border}`, borderRadius: `${THEME.radius}px`, color: s.cd > 0 ? THEME.muted : THEME.text });
    tooltip.attach(chip, () => CARD_TEXT.skillTip(skill.name, skill.desc, s.cd));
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
  const b = button(label, onClick);
  b.dataset.choiceSound = "cursor";
  Object.assign(b.style, { fontSize: "0.8em", padding: "1px 6px", borderRadius: `${THEME.radius}px` });
  b.addEventListener("click", (e) => e.stopPropagation());
  return b;
}

/**
 * 仲間に加わりたがっているときの確認（盤面の上に重ねる）。倒した大ボスの申し出（GD 184 章）にも使う。満員なら「入れ替える」/「断る」。hidden なら出さない（比較画面を開いているとき）。
 * @param {{ onAnswer: (accept: boolean) => void, onFuse: () => void }} handlers onFuse は合成の画面を開く（GD 176 章）
 * @returns {{ element: HTMLElement, update: (state: GameState, hidden: boolean) => void }}
 */
export function createOfferDialog(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "40%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    boxSizing: "border-box", width: "max-content", maxWidth: "calc(92 * var(--vw, 1vw))", flexDirection: "column", gap: "6px", padding: "10px 14px", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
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
  decline.dataset.choiceSound = "cancel";
  const fuse = button(FUSE_TEXT.open, () => handlers.onFuse());
  buttons.append(accept, fuse, decline);
  element.append(title, info, note, buttons);
  element.addEventListener("click", (e) => e.stopPropagation());
  return {
    element,
    update(state, hidden) {
      const boss = hidden ? null : state.bossOffer;
      const offer = boss ?? (state.status === "playing" && !hidden ? state.offer : null);
      element.style.display = offer ? "flex" : "none";
      if (!offer) return;
      const m = { ...offer, id: 0, hp: 0, goal: null, sleep: 0, scale: 1, home: null, ail: { sleep: 0, poison: 0, bind: 0 }, buff: null };
      title.textContent = (boss ? BOSS_RECRUIT_TEXT.offer : TEXT.offerTitle)(monsterName(m));
      const full = !boss && state.allies.length >= RECRUIT.maxAllies;
      setKeyText(accept, full ? TEXT.offerReplace : TEXT.offerAccept);
      fuse.style.display = !boss && state.allies.some((a) => (a.fuse ?? 0) < FUSE.max) ? "" : "none";
      const boost = allyBoost(offer);
      note.textContent = [...(boss ? [BOSS_RECRUIT_TEXT.note] : []), ...(boost.hpRate > 1 ? [TEXT.offerBoost(boost.power * boost.hpRate, boost.power)] : []), ...(full ? [TEXT.offerFullNote] : [])].join("　");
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
  setKeyText(b, label);
  Object.assign(b.style, { font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`, padding: "2px 8px", cursor: "pointer" });
  b.addEventListener("click", onClick);
  return b;
}
