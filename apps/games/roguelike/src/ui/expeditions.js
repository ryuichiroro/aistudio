// クリア記録とストックの表示。選択の結果は input/expeditions.js に渡す。
import { withBossMate } from "../core/boss-recruit.js";
import { bossesCleared, stockAlly, stockRegistration } from "../core/expeditions.js";
import { monsterName } from "../core/monster.js";
import { BOSS_CHOICES } from "../data/bosses.js";
import { DUNGEON_TEXT } from "../data/dungeons.js";
import { CLASSES } from "../data/classes.js";
import { EXPEDITIONS, EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { ITEMS } from "../data/items.js";
import { speciesById } from "../data/monsters.js";
import { TEXT, THEME } from "../data/view.js";
import { createAllyCompare, overlayButton as button } from "./ally-compare.js";
import { line, pickRows } from "./learn.js";
import { createMonsterCard } from "./monster-card.js";

/** @typedef {ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>} Flow */
/** @typedef {import("../core/expeditions.js").ClearEntry} ClearEntry */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/dex.js").Dex} Dex */

/** @param {string[]} ids @returns {string} */
const gearNames = (ids) => ids.map((id) => ITEMS.find((item) => item.id === id)?.name ?? id).join("・") || T.none;

/** @param {ClearEntry} record @returns {string[]} 今回のクリア画面に付け足す行 */
export function clearSummary(record) {
  return [T.defeated(record.boss ? speciesById(record.boss).name : T.unnamedBoss),
    T.companions(record.party.map((ally) => ally.name).join("・") || T.none), T.equipment(gearNames(record.equipment))];
}

/** @param {ClearEntry} record @returns {HTMLElement} */
function historyEntry(record) {
  const entry = document.createElement("details");
  const summary = document.createElement("summary");
  summary.dataset.choiceSound = "cursor";
  summary.textContent = [new Date(record.at).toLocaleString("ja-JP"), clearSummary(record)[0]].join("　");
  summary.style.cursor = "pointer";
  const rows = [T.result(record.level, record.turns, record.seed),
    ...(record.time === null ? [] : [T.duration(TEXT.playTime(record.time))]), ...clearSummary(record).slice(1),
    ...record.party.filter((member) => member.equipment.length).map((member) => `${member.name}　${T.equipment(gearNames(member.equipment))}`),
  ];
  entry.append(summary, ...rows.map((text) => line(text, THEME.muted)));
  Object.assign(entry.style, { padding: "8px", borderBottom: `1px solid ${THEME.border}`, overflowWrap: "anywhere" });
  return entry;
}

/** @param {HTMLElement[]} cards */
function grid(cards) {
  const box = document.createElement("div");
  Object.assign(box.style, { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "8px" });
  box.append(...cards);
  return box;
}

/**
 * タイトルやクリア画面に重ねるクリア記録・ストック画面を作る。
 * @param {Flow} flow
 * @param {import("@kit/tooltip").Tooltip} tooltip
 */
export function createExpeditionPanel(flow, tooltip) {
  const element = document.createElement("div");
  element.dataset.dialog = "expeditions";
  Object.assign(element.style, { position: "absolute", inset: "0", display: "none", alignItems: "center", justifyContent: "center", background: THEME.overlay, zIndex: "4" });
  const dialog = document.createElement("section");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  Object.assign(dialog.style, { boxSizing: "border-box", width: "min(94vw, 840px)", maxHeight: "92dvh", overflowY: "auto",
    padding: "14px", borderRadius: `${THEME.radius}px`, border: `1px solid ${THEME.accent}`, background: THEME.panel, color: THEME.text });
  element.append(dialog);
  element.addEventListener("click", (event) => event.stopPropagation());

  /** @param {string} title @param {HTMLElement[]} body @param {HTMLElement[]} actions */
  function show(title, body, actions) {
    const heading = document.createElement("h2");
    heading.style.margin = "0 0 10px";
    heading.textContent = title;
    dialog.setAttribute("aria-label", title);
    const controls = document.createElement("div");
    Object.assign(controls.style, { marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" });
    const { notice } = flow.view();
    const alert = line(notice, THEME.danger);
    alert.setAttribute("role", "status");
    controls.append(...actions);
    dialog.replaceChildren(heading, ...body, ...(notice ? [alert] : []), controls);
    dialog.scrollTop = 0;
  }

  return {
    element,
    /** @param {GameState} state @param {Dex} dex */
    update(state, dex) {
      const { panel, data, dungeons, canManage } = flow.view();
      element.style.display = panel ? "flex" : "none";
      element.dataset.view = panel?.kind ?? "";
      if (!panel) return;
      const back = button(TEXT.sheetClose, flow.close);
      back.dataset.choiceSound = "cancel";
      if (panel.kind === "history") {
        show(T.history, [line(T.bossCount(bossesCleared(dex), BOSS_CHOICES.length), THEME.accent),
          ...(data.clears.length ? data.clears.map(historyEntry) : [line(T.noClears, THEME.muted)])], [back]);
      } else if (panel.kind === "dungeon") {
        show(DUNGEON_TEXT.pick, dungeons.flatMap((d) => [button(d.name, () => flow.pickDungeon(d.id)), line(d.note, THEME.muted)]), [back]);
      } else if (panel.kind === "stock" || panel.kind === "departure") {
        const selecting = panel.kind === "departure";
        const cards = data.stock.map((entry) => createMonsterCard(stockAlly(entry), tooltip, {
          compact: true, action: button(selecting ? T.pickAlly : T.seeAlly, () => selecting ? flow.pickDeparture(entry.id) : flow.inspect(entry.id)),
        }));
        show(selecting ? T.depart : T.stock, [line(T.stockCount(data.stock.length, EXPEDITIONS.stockLimit), THEME.accent),
          ...(selecting ? [line(T.departHint, THEME.muted)] : []), cards.length ? grid(cards) : line(T.noStock, THEME.muted)],
        selecting ? [button(T.departAlone, () => flow.depart()), back] : [back]);
      } else if (panel.kind === "register") {
        const cards = withBossMate(state).allies.map((ally) => {
          const registration = stockRegistration(data.stock, ally);
          const choose = button(T.registrationAction[registration.kind], () => flow.pickRegistration(ally.id));
          choose.setAttribute("aria-disabled", String(!("ivs" in registration)));
          return createMonsterCard(ally, tooltip, { compact: true, action: choose, notes: registration.kind === "unknownIvs" ? [T.registerUnknownIvs] : [] });
        });
        const skip = button(T.skipRegister, flow.skipRegistration);
        skip.dataset.choiceSound = "cancel";
        show(T.registerTitle, [line(T.registerHint, THEME.muted), grid(cards)], [skip]);
      } else if (panel.kind === "replace") {
        const ally = withBossMate(state).allies.find((entry) => entry.id === panel.ally);
        if (!ally) { show(T.register, [], [back]); return; }
        const target = data.stock.find((entry) => entry.id === panel.target);
        if (target) {
          show(T.register, [line(T.replace(monsterName(stockAlly(target)), monsterName(ally)), THEME.text)], [button(T.replaceYes, flow.replace), back]);
        } else {
          const compare = createAllyCompare(ally, data.stock.map((entry) => stockAlly(entry)), tooltip, {
            decline: flow.skipRegistration, choose: flow.pickReplacement, skipLabel: T.skipRegister,
          });
          show(T.stockFull, [compare], [back]);
        }
      } else if ("id" in panel) {
        const entry = data.stock.find((candidate) => candidate.id === panel.id);
        if (!entry) { show(T.stock, [], [back]); return; }
        const ally = stockAlly(entry);
        if (panel.kind === "class") {
          show(T.depart, pickRows({ allies: [ally] }, { kind: "class", who: ally.id }, (i) => {
            if (i !== null && CLASSES[i]) flow.depart(CLASSES[i].id);
          }, tooltip), [back]);
        } else if (panel.kind === "farewell") {
          const question = line(TEXT.farewellConfirm(monsterName(ally)), THEME.text);
          question.style.whiteSpace = "pre-line";
          show(TEXT.sheetFarewell, [question], [button(TEXT.farewellYes, flow.farewell), back]);
        } else {
          show(T.stock, [createMonsterCard(ally, tooltip, { big: true })], [...(canManage ? [button(TEXT.sheetFarewell, flow.askFarewell)] : []), back]);
        }
      }
    },
  };
}
