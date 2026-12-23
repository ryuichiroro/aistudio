// 記録・ストック・実績・クレジット・ダンジョン選びを重ねる画面。選択の結果は input/expeditions.js に渡す。
import { withBossMate } from "../core/boss-recruit.js";
import { allyOrderStatus } from "../core/ally-order.js";
import { stockAlly, stockRegistration } from "../core/expeditions.js";
import { withMastery } from "../core/effective.js";
import { monsterName } from "../core/monster.js";
import { Z } from "../data/design.js";
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { CREDITS_TEXT } from "../data/credits.js";
import { DUNGEON_TEXT } from "../data/dungeons.js";
import { CLASSES } from "../data/classes.js";
import { EXPEDITIONS, EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { STAT_KEYS } from "../data/rules.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { TEXT, THEME } from "../data/view.js";
import { createAchievementView } from "./achievement-view.js";
import { createAllyCompare } from "./ally-compare.js";
import { createButton } from "./button.js";
import { createPartyOrder, focusedAllyOrder, restoreAllyOrderFocus } from "./ally-order.js";
import { creditList } from "./credits.js";
import { createDungeonPick } from "./dungeon-pick.js";
import { line, pickRows } from "./learn.js";
import { cardGrid, createMonsterCard } from "./monster-card.js";
import { recordList } from "./records.js";
import { createStatChanges } from "./stat-changes.js";
import { createTitleList } from "./title-list.js";

/** @typedef {ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>} Flow */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {{ dex: import("../core/dex.js").Dex, highScores: readonly import("./records.js").ScoreRecord[], achieved: readonly string[], perksOff: readonly string[], titles: import("./achievements.js").Titles }} Records 冒険とは別に残している記録 */

/**
 * 出発の仲間選びの、カードのボタンの文言と状態。枠が埋まっているとき、選んでいない仲間は押せない。
 * @param {readonly { entry: { id: number } }[]} party @param {number} slots @param {number} id
 */
export function departChoice(party, slots, id) {
  const selected = party.some((p) => p.entry.id === id);
  return { label: selected ? T.pickedAlly : T.pickAlly, selected, disabled: !selected && party.length >= slots };
}

/** 窓の幅（px） */
const PANEL_WIDTH = 840;

/** 選んだ仲間の一覧と、その横の「順番」（解放前は一覧だけ。GD 228 章） @param {HTMLElement} names @param {ReturnType<typeof createPartyOrder>} order */
function pickedRow(names, order) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "4px 8px", alignItems: "center" });
  row.append(names, ...(order ? [order.button, order.choices] : []));
  if (order) for (const b of [order.button, ...order.choices.querySelectorAll("button")]) Object.assign(b.style, { minHeight: "44px", padding: "0 10px" });
  return row;
}

/** カードのボタン。読み上げでは仲間の名前も伝える @param {string} label @param {import("../core/monster.js").Ally} ally @param {() => void} onClick @param {Parameters<typeof createButton>[2]} [options] */
function cardButton(label, ally, onClick, options) {
  const button = createButton(label, onClick, options);
  button.setAttribute("aria-label", T.cardAction(label, monsterName(ally)));
  return button;
}

/** 個体値の更新で変わる能力（前と、実際に保存する値） @param {import("../core/stats.js").Stats} before @param {import("../core/stats.js").Stats} after */
const updateNotes = (before, after) => [
  line(T.updateTitle, THEME.muted),
  createStatChanges(STAT_KEYS.filter((k) => after[k] !== before[k]).map((k) => ({ label: CARD_TEXT.statLabels[k], before: before[k], after: after[k] }))),
  line(T.updateNote, THEME.accent),
];

/**
 * タイトルやクリア画面に重ねる記録・ストック・実績・ダンジョン選びの画面を作る。
 * @param {Flow} flow
 * @param {import("@kit/tooltip").Tooltip} tooltip
 * @param {import("./selection-sound.js").Select} select
 * @param {(id: string) => void} onTogglePerk 実績の効果の ON / OFF を押した（GD 199 章）
 * @param {(id: string | null) => void} onWear 名乗る称号を選んだ（GD 221 章）
 */
export function createExpeditionPanel(flow, tooltip, select, onTogglePerk, onWear) {
  const element = document.createElement("div");
  element.dataset.dialog = "expeditions";
  Object.assign(element.style, { position: "absolute", inset: "0", display: "none", alignItems: "center", justifyContent: "center", background: THEME.overlay, zIndex: Z.entry });
  const dialog = document.createElement("section");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  Object.assign(dialog.style, { boxSizing: "border-box", maxHeight: "calc(92 * var(--dvh, 1dvh))", overflowY: "auto",
    padding: "14px", borderRadius: `${THEME.radius}px`, border: `1px solid ${THEME.accent}`, background: THEME.panel, color: THEME.text });
  element.append(dialog);
  element.dataset.backdrop = ""; // 枠の外を押すと閉じる（input/outside.js）
  element.addEventListener("click", (event) => event.stopPropagation());
  element.tabIndex = -1; // 余白を押しても、キー入力をこの画面で受け取る
  /** 移動キーで選ぶ部品（ダンジョン選び・称号の一覧・実績） @type {{ key: (e: KeyboardEvent) => void } | null} */
  let pick = null;
  /** 窓が画面に出てから、ダンジョンか称号の一覧の行を選ぶ・実績の見ていた位置へ戻す @type {(() => void) | null} */
  let settle = null;
  element.addEventListener("keydown", (event) => {
    pick?.key(event);
    const kind = element.dataset.view;
    if ((kind === "departure" || kind === "class") && event.target instanceof HTMLButtonElement &&
      (event.key === "Enter" || event.key === " ")) event.stopPropagation();
  });

  const achievements = createAchievementView({ onToggle: onTogglePerk, onTitles: flow.openTitles, select });

  /** @param {string} title @param {HTMLElement[]} body @param {HTMLElement[]} actions @param {HTMLElement} [corner] 見出しの右に置くボタン */
  function show(title, body, actions, corner) {
    const heading = document.createElement("h2");
    heading.style.margin = "0 0 10px";
    heading.textContent = title;
    const top = document.createElement("div");
    Object.assign(top.style, { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" });
    top.append(heading, ...(corner ? [corner] : []));
    dialog.setAttribute("aria-label", title);
    const controls = document.createElement("div");
    Object.assign(controls.style, { marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" });
    const { notice } = flow.view();
    const alert = line(notice, THEME.danger);
    alert.setAttribute("role", "status");
    controls.append(...actions);
    dialog.replaceChildren(top, ...body, ...(notice ? [alert] : []), ...(actions.length ? [controls] : []));
    dialog.scrollTop = 0;
  }

  return {
    element,
    /** 描き直して窓を開いたあとに呼ぶ（それまでは背後にあるものとして選べなくしてあり、フォーカスを置けない。ui/layers.js） */
    settle: () => settle?.(),
    /** @param {GameState} state @param {Records} records */
    update(state, { dex, highScores, achieved, perksOff, titles }) {
      const { panel, data, party, slots, stockLevel, dungeons, canManage } = flow.view();
      const fromStock = (/** @type {import("../core/expeditions.js").StockEntry} */ entry) => withMastery(stockAlly(entry, undefined, undefined, stockLevel), state.allyRate);
      element.style.display = panel ? "flex" : "none";
      const before = element.dataset.view;
      element.dataset.view = panel?.kind ?? "";
      pick = null;
      settle = null;
      if (!panel) return;
      dialog.style.width = `min(calc(94 * var(--vw, 1vw)), ${PANEL_WIDTH}px)`;
      const stockTitle = T.stockCount(data.stock.length, EXPEDITIONS.stockLimit);
      const closeButton = () => {
        const b = createButton(TEXT.sheetClose, flow.close, { sound: "cancel" });
        b.dataset.titlePaneBack = "";
        return b;
      };
      const back = closeButton();
      if (panel.kind === "history") {
        show(T.openRecords, recordList(highScores, data.clears, dex), [back]);
      } else if (panel.kind === "credits") {
        show(CREDITS_TEXT.title, creditList(), [back]);
      } else if (panel.kind === "achievements") {
        if (before !== "achievements" && before !== "titles") achievements.reset(); // 称号の一覧から戻ったときは、見ていた所のまま
        achievements.update({ done: achieved, off: perksOff, titles });
        if (before !== "achievements") {
          show(ACHIEVEMENT_TEXT.title, [achievements.element], [], closeButton());
          settle = achievements.settle;
        }
        pick = achievements;
      } else if (panel.kind === "dungeon") {
        const picked = before === "dungeon" && document.activeElement instanceof HTMLElement ? document.activeElement.dataset.dungeon : undefined; // 描き直しても、選んでいたもののまま
        const choose = createDungeonPick(dungeons, flow.pickDungeon, select);
        pick = choose;
        show(DUNGEON_TEXT.pick, [choose.element], [back]);
        settle = () => choose.focus(picked);
      } else if (panel.kind === "titles") {
        const top = before === "titles" ? dialog.scrollTop : 0;
        const pressed = before === "titles" && document.activeElement instanceof HTMLElement ? document.activeElement.dataset.heroTitle : undefined; // 選んだあとも、押した行のまま
        const list = createTitleList(titles, onWear, select);
        pick = list;
        show(HERO_TITLE_TEXT.list, list.elements, [back], closeButton());
        settle = () => list.focus(pressed);
        dialog.scrollTop = top;
      } else if (panel.kind === "stock" || panel.kind === "departure") {
        const selecting = panel.kind === "departure";
        const top = before === "departure" ? dialog.scrollTop : 0; // 外したときは、見ていた位置と押したボタンのまま
        const pressed = document.activeElement?.closest("[data-card]")?.getAttribute("data-card");
        const focusedOrder = selecting ? focusedAllyOrder() : undefined;
        const members = party.map(({ entry }) => ({ id: entry.id, name: monsterName(fromStock(entry)) }));
        const order = selecting && members.length > 0 ? createPartyOrder(allyOrderStatus(achieved, members.length), members, flow.reorderDeparture) : null;
        const cards = data.stock.map((entry) => {
          const choice = departChoice(party, slots, entry.id);
          const ally = fromStock(entry);
          const action = selecting ? cardButton(choice.label, ally, () => flow.pickDeparture(entry.id), { kind: "decide", pressed: choice.selected, disabled: choice.disabled }) : cardButton(T.seeAlly, ally, () => flow.inspect(entry.id));
          return createMonsterCard(ally, tooltip, { compact: true, aligned: true, action, ...(selecting && choice.selected ? { selected: true } : {}) });
        });
        const leave = (/** @type {import("./button.js").ButtonKind} */ kind) => createButton(T.departReady, () => flow.depart(), { kind }); // 上と下の 2 つ。金の塗りは上だけ
        show(selecting ? T.depart : stockTitle, [
          ...(selecting ? [line(stockTitle, THEME.accent), line(T.departHint(slots), THEME.muted)] : []),
          ...(selecting && party.length ? [pickedRow(line(T.departPicked(members.map((p) => p.name).join("・"), slots - party.length), THEME.text), order), leave("decide")] : []), cards.length ? cardGrid(cards) : line(T.noStock, THEME.muted)],
        selecting ? [party.length ? leave("normal") : createButton(T.departAlone, () => flow.depart()), back] : [back]);
        if (selecting) {
          dialog.scrollTop = top;
          if (focusedOrder) restoreAllyOrderFocus(dialog, focusedOrder);
          else if (before === "departure" && pressed) /** @type {HTMLElement | null} */ (dialog.querySelector(`[data-card="${pressed}"] button`))?.focus({ preventScroll: true });
        }
      } else if (panel.kind === "register") {
        const cards = withBossMate(state).allies.map((ally) => {
          const registration = stockRegistration(data.stock, ally);
          const stored = registration.kind === "update" ? data.stock.find((entry) => entry.id === registration.id) : undefined;
          const choose = cardButton(T.registrationAction[registration.kind], ally, () => flow.pickRegistration(ally.id), { kind: "decide", disabled: !("ivs" in registration) });
          return createMonsterCard(ally, tooltip, { compact: true, aligned: true, action: choose, notes: registration.kind === "unknownIvs" ? [T.registerUnknownIvs] : registration.kind === "update" && stored ? updateNotes(stored.ivs, registration.ivs) : [] });
        });
        const skip = createButton(T.skipRegister, flow.skipRegistration, { sound: "cancel" });
        const { font, cardWidth, minWidth } = MONSTER_CARD.register;
        dialog.style.width = `min(calc(94 * var(--vw, 1vw)), ${Math.max(minWidth, cards.length * cardWidth)}px)`;
        const list = cardGrid(cards);
        Object.assign(list.style, { fontSize: font, margin: "0 auto" });
        show(T.registerTitle, [line(T.registerHint(stockLevel), THEME.muted), list], [skip]);
      } else if (panel.kind === "replace") {
        const ally = withBossMate(state).allies.find((entry) => entry.id === panel.ally);
        if (!ally) { show(T.register, [], [back]); return; }
        const target = data.stock.find((entry) => entry.id === panel.target);
        if (target) {
          show(T.register, [line(T.replace(monsterName(fromStock(target)), monsterName(ally)), THEME.text)], [createButton(T.replaceYes, flow.replace, { kind: "danger" }), back]);
        } else {
          const compare = createAllyCompare(ally, data.stock.map((entry) => fromStock(entry)), tooltip, {
            decline: flow.skipRegistration, choose: flow.pickReplacement, skipLabel: T.skipRegister,
          });
          show(T.stockFull, [compare], [back]);
        }
      } else if ("id" in panel) {
        const entry = data.stock.find((candidate) => candidate.id === panel.id);
        if (!entry) { show(stockTitle, [], [back]); return; }
        const ally = fromStock(entry);
        if (panel.kind === "class") {
          show(T.depart, pickRows({ allies: [ally] }, { kind: "class", who: ally.id }, (i) => {
            if (i !== null && CLASSES[i]) flow.depart(CLASSES[i].id);
          }, tooltip), [back]);
        } else if (panel.kind === "farewell") {
          const question = line(TEXT.farewellConfirm(monsterName(ally)), THEME.text);
          question.style.whiteSpace = "pre-line";
          show(TEXT.sheetFarewell, [question], [createButton(TEXT.farewellYes, flow.farewell, { kind: "danger" }), back]);
        } else {
          show(stockTitle, [createMonsterCard(ally, tooltip, { big: true })], [...(canManage ? [createButton(TEXT.sheetFarewell, flow.askFarewell)] : []), back]);
        }
      }
    },
  };
}
