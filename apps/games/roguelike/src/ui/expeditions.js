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
import { HERO_KIT_TEXT } from "../data/heroes.js";
import { CLASSES } from "../data/classes.js";
import { EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { STAT_KEYS } from "../data/rules.js";
import { HERO_TITLE_TEXT } from "../data/hero-title.js";
import { TEXT, THEME } from "../data/view.js";
import { createAchievementView } from "./achievement-view.js";
import { createAllyCompare } from "./ally-compare.js";
import { createButton } from "./button.js";
import { createOrderFocus } from "./ally-order.js";
import { creditList } from "./credits.js";
import { createDepartureParty } from "./departure-party.js";
import { createDungeonPick } from "./dungeon-pick.js";
import { createHeroPick } from "./hero-pick.js";
import { line, pickHead, pickRows } from "./learn.js";
import { cardGrid, cardRowWidth, createMonsterCard } from "./monster-card.js";
import { setPhrases } from "./phrase.js";
import { recordList } from "./records.js";
import { createStatChanges } from "./stat-changes.js";
import { createTitleList } from "./title-list.js";
import { createWindow } from "./window.js";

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

/** 画面ごとの窓の大きさ。書いていないものは中 @type {Readonly<Record<string, import("./window.js").WindowSize>>} */
const SIZES = Object.freeze({ history: "large", stock: "large", departure: "large", dungeon: "large", register: "large", replace: "large", class: "large", details: "large", farewell: "small" });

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
  setPhrases(line("", THEME.accent), T.updateNote),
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
  element.className = "win-backdrop";
  Object.assign(element.style, { display: "none", zIndex: Z.entry });
  const win = createWindow("expedition", { tag: "section", onClose: flow.close });
  const { element: dialog, body } = win;
  win.show(true); // 開閉は幕ごと
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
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
    if (kind === "hero" && event.repeat && event.key === "Enter") { event.preventDefault(); event.stopPropagation(); } // 前の画面から押したままの Enter で決めない
    if ((kind === "departure" || kind === "class" || kind === "hero") && event.target instanceof HTMLButtonElement &&
      (event.key === "Enter" || event.key === " ")) event.stopPropagation();
  });

  const heroPick = createHeroPick({ onChoose: flow.chooseHero, onOk: flow.pickHero, select });
  const orderFocus = createOrderFocus(dialog);
  const achievements = createAchievementView({ onToggle: onTogglePerk, onTitles: flow.openTitles, select });

  /** @param {string} title @param {HTMLElement[]} rows @param {HTMLElement[]} [actions] @param {boolean} [back] 右上に「戻る」を出すか（下にやめるボタンのある画面では出さない） */
  function show(title, rows, actions = [], back = true) {
    win.heading(title);
    dialog.setAttribute("aria-label", title);
    const { notice } = flow.view();
    const alert = line(notice, THEME.danger);
    alert.setAttribute("role", "status");
    win.closeAs(back ? "back" : null);
    win.actions(actions);
    body.replaceChildren(...rows, ...(notice ? [alert] : []));
    body.scrollTop = 0;
  }

  return {
    element,
    /** 描き直して窓を開いたあとに呼ぶ（それまでは背後にあるものとして選べなくしてあり、フォーカスを置けない。ui/layers.js） */
    settle: () => settle?.(),
    /** @param {GameState} state @param {Records} records */
    update(state, { dex, highScores, achieved, perksOff, titles }) {
      const { panel, data, defeats, party, slots, stockLevel, stockLimit, dungeons, hero, resumable, canManage, viewOnly } = flow.view();
      const fromStock = (/** @type {import("../core/expeditions.js").StockEntry} */ entry) => withMastery(stockAlly(entry, undefined, undefined, stockLevel), state.allyRate);
      element.style.display = panel ? "flex" : "none";
      const before = element.dataset.view;
      element.dataset.view = panel?.kind ?? "";
      pick = null;
      settle = null;
      if (!panel) return;
      dialog.style.width = "";
      win.size(SIZES[panel.kind] ?? "medium");
      win.line(panel.kind === "farewell" || (panel.kind === "replace" && panel.target !== undefined) ? "alert" : "normal");
      const stockTitle = T.stockCount(data.stock.length, stockLimit);
      if (panel.kind === "history") {
        show(T.openRecords, recordList(highScores, data.clears, defeats, dex));
      } else if (panel.kind === "credits") {
        show(CREDITS_TEXT.title, creditList());
      } else if (panel.kind === "achievements") {
        if (before !== "achievements" && before !== "titles") achievements.reset(); // 称号の一覧から戻ったときは、見ていた所のまま
        achievements.update({ done: achieved, off: perksOff, titles, viewOnly });
        if (before !== "achievements") {
          show(ACHIEVEMENT_TEXT.title, [achievements.element]);
          settle = achievements.settle;
        }
        pick = achievements;
      } else if (panel.kind === "dungeon") {
        const picked = before === "dungeon" && document.activeElement instanceof HTMLElement ? document.activeElement.dataset.dungeon : undefined; // 描き直しても、選んでいたもののまま
        const choose = createDungeonPick(dungeons, flow.pickDungeon, select);
        pick = choose;
        show(DUNGEON_TEXT.pick, [choose.element]);
        settle = () => choose.focus(picked);
      } else if (panel.kind === "hero" && hero) {
        heroPick.update(hero, resumable);
        if (before !== "hero") {
          show(HERO_KIT_TEXT.pick, [heroPick.element], [heroPick.ok]);
          settle = heroPick.focus;
        }
        pick = heroPick;
      } else if (panel.kind === "titles") {
        const top = before === "titles" ? body.scrollTop : 0;
        const pressed = before === "titles" && document.activeElement instanceof HTMLElement ? document.activeElement.dataset.heroTitle : undefined; // 選んだあとも、押した行のまま
        const list = createTitleList(titles, onWear, select);
        pick = list;
        show(HERO_TITLE_TEXT.list, list.elements);
        settle = () => list.focus(pressed);
        body.scrollTop = top;
      } else if (panel.kind === "stock" || panel.kind === "departure") {
        const selecting = panel.kind === "departure";
        const top = before === "departure" ? body.scrollTop : 0; // 外したときは、見ていた位置と押したボタンのまま
        const pressed = document.activeElement?.closest("[data-card]")?.getAttribute("data-card");
        const order = { status: allyOrderStatus(achieved, party.length), ...flow.order.view() };
        orderFocus.keep();
        const cards = data.stock.map((entry) => {
          const choice = departChoice(party, slots, entry.id);
          const ally = fromStock(entry);
          const action = selecting ? cardButton(choice.label, ally, () => flow.pickDeparture(entry.id), { kind: "decide", pressed: choice.selected, disabled: choice.disabled }) : cardButton(T.seeAlly, ally, () => flow.inspect(entry.id));
          return createMonsterCard(ally, tooltip, { compact: true, aligned: true, action, ...(selecting && choice.selected ? { selected: true } : {}) });
        });
        show(selecting ? T.depart : stockTitle, [
          ...(selecting ? [line(stockTitle, THEME.accent), line(T.departHint(slots), THEME.muted)] : []),
          ...(selecting && party.length ? [createDepartureParty(party.map(({ entry }) => ({ id: entry.id, ally: fromStock(entry) })), slots - party.length, order, flow.order)] : []), cards.length ? cardGrid(cards) : line(T.noStock, THEME.muted)],
        selecting ? [createButton(party.length ? T.departReady : T.departAlone, () => flow.depart(), { kind: party.length ? "decide" : "normal" })] : []);
        if (selecting) {
          body.scrollTop = top;
          if (before === "departure" && pressed) /** @type {HTMLElement | null} */ (dialog.querySelector(`[data-card="${pressed}"] button`))?.focus({ preventScroll: true });
          orderFocus.restore(order);
        }
      } else if (panel.kind === "register") {
        const cards = withBossMate(state).allies.map((ally) => {
          const registration = stockRegistration(data.stock, ally);
          const stored = registration.kind === "update" ? data.stock.find((entry) => entry.id === registration.id) : undefined;
          const choose = cardButton(T.registrationAction[registration.kind], ally, () => flow.pickRegistration(ally.id), { kind: "decide", disabled: !("ivs" in registration) });
          return createMonsterCard(ally, tooltip, { compact: true, aligned: true, action: choose, notes: registration.kind === "unknownIvs" ? [T.registerUnknownIvs] : registration.kind === "update" && stored ? updateNotes(stored.ivs, registration.ivs) : [] });
        });
        const skip = createButton(T.skipRegister, flow.skipRegistration, { kind: "cancel", sound: "cancel" });
        dialog.style.width = cardRowWidth(cards.length);
        const list = cardGrid(cards);
        Object.assign(list.style, { fontSize: MONSTER_CARD.row.font, margin: "0 auto" });
        show(T.registerTitle, [line(T.registerHint(stockLevel), THEME.muted), list], [skip], false);
      } else if (panel.kind === "replace") {
        const ally = withBossMate(state).allies.find((entry) => entry.id === panel.ally);
        if (!ally) { show(T.register, []); return; }
        const target = data.stock.find((entry) => entry.id === panel.target);
        if (target) {
          show(T.register, [line(T.replace(monsterName(fromStock(target)), monsterName(ally)), THEME.text)], [createButton(T.replaceYes, flow.replace, { kind: "danger" })]);
        } else {
          const compare = createAllyCompare(ally, data.stock.map((entry) => fromStock(entry)), tooltip, {
            decline: flow.skipRegistration, choose: flow.pickReplacement, skipLabel: T.skipRegister,
          });
          dialog.style.width = cardRowWidth(data.stock.length + 1);
          show(T.stockFull, [compare]);
        }
      } else if ("id" in panel) {
        const entry = data.stock.find((candidate) => candidate.id === panel.id);
        if (!entry) { show(stockTitle, []); return; }
        const ally = fromStock(entry);
        if (panel.kind === "class") {
          const pick = /** @type {const} */ ({ kind: "class", who: ally.id });
          show(T.depart, [line(pickHead({ allies: [ally] }, pick).title, THEME.accent), ...pickRows({ allies: [ally] }, pick, (i) => { if (CLASSES[i]) flow.depart(CLASSES[i].id); }, tooltip)]);
        } else if (panel.kind === "farewell") {
          const question = line(TEXT.farewellConfirm(monsterName(ally)), THEME.text);
          question.style.whiteSpace = "pre-line";
          show(TEXT.sheetFarewell, [question], [createButton(TEXT.farewellYes, flow.farewell, { kind: "danger" })]);
        } else {
          show(stockTitle, [createMonsterCard(ally, tooltip, { big: true })], canManage ? [createButton(TEXT.sheetFarewell, flow.askFarewell)] : []);
        }
      }
    },
  };
}
