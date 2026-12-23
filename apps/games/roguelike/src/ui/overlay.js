// 盤面の上に重ねる画面（GD 10・11 章）: ステータス（自分 / 仲間で同じ部品）、お別れの確認、入れ替えの比較と確認。描画のみ。
import { FOCUS_ROOM, SPACE, Z } from "../data/design.js";
import { SHEET_FIT, THEME, TEXT } from "../data/view.js";
import { createSpriteCanvas } from "@kit/pixel";
import { HERO_CHOICES, HERO_LOOK } from "../data/hero-look.js";
import { heroPortrait } from "./hero.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { allyFromOffer } from "../core/allies.js";
import { offerAdvice } from "../core/class-advice.js";
import { ADVICE_TEXT } from "../data/class-advice.js";
import { classById } from "../data/classes.js";
import { itemAt } from "../core/items.js";
import { monsterName } from "../core/monster.js";
import { itemById } from "../data/items.js";
import { EAT_ALLY } from "../data/rules.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { createMonsterCard } from "./monster-card.js";
import { createAllyCompare } from "./ally-compare.js";
import { createButton } from "./button.js";
import { allyNotes, playerSheet } from "./sheet-text.js";
import { createGearCompare } from "./gear-compare.js";
import { createGearList } from "./gear-list.js";
import { createAllotPanel } from "./allot-panel.js";
import { pointsLeft } from "../core/allot.js";
import { currentUiScale, fitHeight, sheetStacked } from "./ui-scale.js";
import { createTitleBadge } from "./title-badge.js";
import { fusePanel } from "./fuse-panel.js";
import { allyLines, lines, numLines, phraseLines, section, skillRows } from "./sheet-lines.js";
import { createPassiveTable } from "./passive-table.js";
import { cardModel } from "./card-model.js";
import { effectLines } from "./effects.js";
import { EFFECT_TEXT } from "../data/effects.js";
import { FUSE, FUSE_TEXT } from "../data/fuse.js";
import { giveView } from "../input/give.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/**
 * 重ねる画面の開閉（state には入れない）。sheet はステータス画面（confirming は「お別れ」か「食べる」の確認中）、compare は入れ替えの比較画面（素材にする仲間を選ぶと、上に fuse を開く。GD 177 章）。
 * equipPick は装備する相手を選んでいる持ち物の位置（"foot" は足元の装備品。GD 78 章）、givePick は使う相手を選んでいる持ち物かスキル（GD 45 章）、fuse は合成の画面（GD 176 章）。
 * @typedef {{ sheet: { target: "player" | number, confirming: "farewell" | "eat" | null, plan?: import("../core/allot.js").Allot } | null, compare: { open: true } | null, equipPick: number | "foot" | null, givePick: import("../input/give.js").GivePick | null, fuse?: import("../input/fuse.js").FuseView | null, heroLook?: import("../data/hero-look.js").HeroLook }} OverlayView
 */
/**
 * 重ねる画面での操作。main.js が view を変えるか、action にして dispatch する。
 * @typedef {{ type: "openSheet", target: "player" | number }
 *   | { type: "back" }
 *   | { type: "askFarewell" } | { type: "askEat" }
 *   | { type: "confirmSheet" }
 *   | { type: "pick", id: number }
 *   | { type: "giveUp" }
 *   | { type: "equipTo", target: "player" | number }
 *   | { type: "giveTo", target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("../core/equipment.js").EquipSlot }
 *   | { type: "allotPlan", plan: import("../core/allot.js").Allot } | { type: "allotApply" } | { type: "allotOpen" } | { type: "allotClose" }
 *   | { type: "askFuse" } | { type: "fusePick", id: number } | { type: "fusePlan", plan: import("../core/fuse.js").FusePlan } | { type: "fuseApply" }
 *   | { type: "toggleSkills" }} UiCommand confirmSheet は確認中のお別れか食べるを行う。toggleSkills は開いている仲間の「スキルを使う」を切り替える。giveUp は入れ替えずに新しい仲間をあきらめる。allotOpen・allotClose はレベルアップの選択の中の、能力ポイントを振る欄
 */

/** 取り消せない操作（お別れ・食べる・合成。ボタンを危険の見た目にする） @type {readonly UiCommand["type"][]} */
const FINAL = ["confirmSheet", "fuseApply"];

/**
 * 重ねる画面を作る。中のクリックは外へ伝えない。state か view が変わったときだけ作り直す（押している途中のボタンとスクロールの位置を保つ）。
 * @param {(cmd: UiCommand) => void} onUi
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明
 * @returns {{ element: HTMLElement, update: (state: GameState, view: OverlayView) => void, fit: () => void }} fit は表示領域が変わったときに、ステータス画面を高さに収め直す
 */
export function createOverlay(onUi, tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: Z.window,
    flexDirection: "column", gap: "8px", padding: "12px 14px", width: "max-content", maxWidth: "calc(94 * var(--vw, 1vw))", maxHeight: "calc(94 * var(--dvh, 1dvh))",
    overflowY: "auto", boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "overlay";
  element.addEventListener("click", (e) => e.stopPropagation());

  /**
   * @param {string | HTMLElement[]} title 空なら見出しを出さない
   * @param {HTMLElement[]} body
   * @param {[string, UiCommand][]} buttons 空なら下のボタンの列を出さない
   * @param {string} [width] 画面の幅（省くと中身に合わせる）
   * @param {boolean} [fitted] ステータスか: 高さに収まるように縮め、「閉じる」（buttons の最後）は送らなくても見える位置に置く
   */
  const show = (title, body, buttons, width = "max-content", fitted = false) => {
    const head = document.createElement("div");
    Object.assign(head.style, { color: THEME.accent, fontWeight: "bold", whiteSpace: "pre-wrap", fontSize: "1.1em" });
    head.append(...(typeof title === "string" ? [title] : title));
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" });
    row.append(...buttons.map(([label, cmd]) => createButton(label, () => onUi(cmd), { kind: FINAL.includes(cmd.type) ? "danger" : "normal", sound: cmd.type === "back" ? "cancel" : undefined })));
    const rows = buttons.length > 0 ? [row] : [];
    if (fitted && stacked && buttons.length > 1) { // 1 列では、ほかのボタンは中身といっしょに送り、「閉じる」だけを残す
      const last = document.createElement("div");
      Object.assign(last.style, { display: "flex", justifyContent: "flex-end" });
      last.append(/** @type {HTMLElement} */ (row.lastElementChild));
      rows.push(last);
    }
    if (fitted) Object.assign(rows[rows.length - 1].style, { position: "sticky", bottom: `-${SPACE.lg}px`, background: THEME.panel, marginBottom: `-${SPACE.lg}px`, padding: `${SPACE.xs}px 0 ${SPACE.lg}px` });
    element.style.scrollPaddingBottom = fitted ? `calc(44px + ${SPACE.lg + SPACE.xs}px + ${FOCUS_ROOM})` : ""; // Tab で選んだ部品が「閉じる」の下に隠れないように
    element.replaceChildren(...(title ? [head] : []), ...body, ...rows);
    element.style.width = width;
    element.style.display = "flex";
    fitting = fitted;
    fitHeight(element, fitting);
  };
  let fitting = false;
  let stacked = false; // 列が横に並ばない幅か（スマホ）
  const sheetWidth = (/** @type {number} */ max) => `min(calc(${SHEET_FIT.widthRatio * 100} * var(--vw, 1vw)), ${max}px)`;

  /**
   * 相手を選ぶボタンを縦に並べる（番号キーの案内つき）。extra はボタンの中に足す行。
   * @param {{ target: "player" | number, label: string, disabled: boolean, extra?: HTMLElement }[]} options
   * @param {"equipTo" | "giveTo"} type
   * @returns {HTMLElement}
   */
  const whoColumn = (options, type) => {
    const column = document.createElement("div");
    Object.assign(column.style, { display: "flex", flexDirection: "column", gap: "8px" });
    column.append(...options.map((o, i) => {
      const b = createButton(`{${i + 1}. }${o.label}`, () => onUi({ type, target: o.target }), { layout: o.extra ? "card" : "row", disabled: o.disabled });
      if (o.extra) b.append(o.extra);
      return b;
    }));
    return column;
  };

  /** 外せる装備欄 @param {import("../core/equipment.js").Equipment} equipment @param {"player" | number} target @param {boolean} [across] */
  const gearList = (equipment, target, across) => createGearList(equipment, (slot) => onUi({ type: "unequip", target, slot }), across);
  /** 一時的な効果の段（なければ見出しごと出さない） @param {string[]} rows */
  const effectSection = (rows) => (rows.length > 0 ? [section(EFFECT_TEXT.title, phraseLines(rows))] : []);

  /** @type {GameState | null} */
  let lastState = null;
  let lastView = "";
  let lastPlace = "";
  /** @type {OverlayView | null} */
  let shown = null;
  const self = {
    element,
    fit: () => {
      if (element.style.display === "none") return;
      if (lastState && shown) self.update(lastState, shown); // 1 列と 2 列以上が入れ替わったら、並べ直す
      fitHeight(element, fitting);
    },
    /** @param {GameState} state @param {OverlayView} view */
    update(state, view) {
      shown = view;
      stacked = sheetStacked(document.documentElement.clientWidth / currentUiScale(), view.sheet?.target === "player");
      const key = JSON.stringify([view.sheet, view.compare, view.equipPick, view.givePick, view.fuse, view.heroLook, stacked]);
      if (state === lastState && key === lastView) return;
      const place = JSON.stringify([view.sheet && { ...view.sheet, plan: null }, view.compare, view.equipPick, view.givePick, view.fuse && { ...view.fuse, plan: null }]); // 仮の割り振りだけが変わったときは、スクロールの位置を保つ
      if (place !== lastPlace) { tooltip.hide(); element.scrollTop = 0; }
      lastPlace = place;
      lastState = state;
      lastView = key;
      const playing = state.status === "playing";
      const fuse = playing && view.fuse ? fusePanel(state, view.fuse, onUi, tooltip) : null;
      if (fuse) {
        tooltip.hide();
        show(fuse.title, fuse.body, [.../** @type {[string, UiCommand][]} */ (fuse.confirm ? [[fuse.confirm, { type: "fuseApply" }]] : []), [TEXT.cancel, { type: "back" }]], `min(calc(94 * var(--vw, 1vw)), ${MONSTER_CARD.sheetWidth}px)`);
        return;
      }
      if (playing && view.compare && state.offer) {
        const fresh = allyFromOffer(state, state.offer);
        const advice = offerAdvice(state); // クラスのロック中は出さない（GD 232 章）
        const compare = createAllyCompare(fresh, state.allies, tooltip, {
          decline: () => onUi({ type: "giveUp" }), choose: (id) => onUi({ type: "pick", id }), chooseLabel: FUSE_TEXT.pick,
          under: advice ? [ADVICE_TEXT.recommend(advice.classes.flatMap((id) => classById(id) ?? [])), ADVICE_TEXT.reasons(advice.reasons)] : [],
        });
        show(TEXT.compareTitle, [note(CARD_TEXT.compareNote), compare], [], `min(calc(94 * var(--vw, 1vw)), ${MONSTER_CARD.compareWidth}px)`);
        return;
      }
      const pickIndex = playing ? view.equipPick : null;
      const picked = pickIndex === "foot" ? itemAt(state, state.player) : pickIndex !== null ? state.inventory[pickIndex] : null;
      if (picked) {
        const item = itemById(picked);
        const who = [{ target: /** @type {"player" | number} */ ("player"), label: TEXT.equipSelf }, ...state.allies.map((a) => ({ target: a.id, label: monsterName(a) }))]
          .map((w) => ({ ...w, disabled: false, extra: createGearCompare(state, picked, w.target) })); // 今の装備との比較（GD 62 章）
        show(TEXT.equipWho(item.name), [lines([item.description]), whoColumn(who, "equipTo")], [[TEXT.cancel, { type: "back" }]]);
        return;
      }
      const give = playing && view.givePick ? giveView(state, view.givePick) : null;
      if (give) {
        show(give.title, [whoColumn(give.options, "giveTo")], [[TEXT.cancel, { type: "back" }]]);
        return;
      }
      const target = playing ? view.sheet?.target : undefined;
      const ally = typeof target === "number" ? state.allies.find((a) => a.id === target) : undefined;
      if (target === "player") {
        const sheet = playerSheet(state);
        const choice = HERO_CHOICES.find(({ id }) => id === view.heroLook) ?? HERO_CHOICES[0];
        const { rows, palette } = heroPortrait(state.player.equipment, choice.id);
        const portrait = createSpriteCanvas(rows, palette, HERO_LOOK.scale);
        portrait.style.imageRendering = "pixelated";
        portrait.setAttribute("role", "img");
        portrait.setAttribute("aria-label", choice.name);
        const summary = document.createElement("div");
        Object.assign(summary.style, { display: "flex", alignItems: "center", flexWrap: stacked ? "nowrap" : "wrap", gap: "8px" });
        const stats = numLines(sheet.lines);
        if (stacked) Object.assign(stats.style, { flex: "1", minWidth: "0" });
        summary.append(portrait, stats);
        const allot = createAllotPanel(state, view.sheet?.plan ?? {}, onUi, "var(--text-xs)");
        const gear = gearList(state.player.equipment, "player", !stacked);
        const passives = section(PLAY_TEXT.passiveTitle, createPassiveTable(sheet.passives, tooltip, stacked));
        const effects = effectSection(sheet.effects);
        const record = section(TEXT.sheetRecordTitle, numLines([sheet.record]));
        const points = pointsLeft(state.player) > 0;
        const body = stacked // 1 列では、よく見るものから並べる。能力ポイントは、残っているときだけ上に出す
          ? columns([summary, ...effects, ...(points ? [allot] : []), gear, passives, ...(points ? [] : [allot]), record])
          : columns([summary, allot], [gear, passives, ...effects, record]);
        if (!stacked) Object.assign(body.style, { display: "grid", gridTemplateColumns: `${SHEET_FIT.heroLeft}px minmax(0, 1fr)` }); // 右を広く取る
        const name = document.createElement("span");
        name.textContent = sheet.title;
        Object.assign(name.style, { marginRight: "8px", color: THEME.strong });
        show([name, ...(sheet.heroTitle ? [createTitleBadge(sheet.heroTitle)] : [])], [body], [[TEXT.sheetClose, { type: "back" }]], sheetWidth(SHEET_FIT.heroWidth), true);
      } else if (ally && view.sheet?.confirming) {
        const eat = view.sheet.confirming === "eat";
        const question = eat ? TEXT.eatConfirm(monsterName(ally), EAT_ALLY) : TEXT.farewellConfirm(monsterName(ally));
        show(question, eat ? [] : [note(PLAY_TEXT.partOrEat)], [
          [eat ? TEXT.eatYes : TEXT.farewellYes, { type: "confirmSheet" }],
          .../** @type {[string, UiCommand][]} */ (eat ? [] : [[TEXT.sheetEat, { type: "askEat" }]]), // 別れる前に、食べるほうも選べる（GD 82 章）
          [TEXT.cancel, { type: "back" }],
        ]);
      } else if (ally) {
        const card = createMonsterCard(ally, tooltip, { big: true, gearApart: true, spriteScale: stacked ? SHEET_FIT.stackedSprite : undefined });
        card.style.border = "none";
        card.style.padding = "0";
        /** @type {[string, UiCommand][]} */
        const buttons = state.offer ? [] : [[TEXT.sheetFarewell, { type: "askFarewell" }], [TEXT.sheetEat, { type: "askEat" }]];
        if (!state.offer && state.allies.length > 1 && (ally.fuse ?? 0) < FUSE.max) buttons.unshift([FUSE_TEXT.sheetOpen, { type: "askFuse" }]);
        buttons.unshift([TEXT.skillToggle(ally.useSkills), { type: "toggleSkills" }]);
        show("", [columns([card], [gearList(ally.equipment, ally.id), section(CARD_TEXT.skills, skillRows(cardModel(ally).skills)), ...effectSection(effectLines(state, ally)), allyLines(allyNotes(ally))])], [...buttons, [TEXT.sheetClose, { type: "back" }]], sheetWidth(SHEET_FIT.allyWidth), true);
      } else {
        element.style.display = "none";
      }
    },
  };
  return self;
}

/** ステータス画面の横に並ぶ列（幅が足りない列は下に並ぶ） @param {HTMLElement[][]} groups @returns {HTMLElement} */
function columns(...groups) {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", gap: "8px 16px" });
  el.append(...groups.map((group) => {
    const column = document.createElement("div");
    Object.assign(column.style, { display: "flex", flexDirection: "column", gap: "8px", flex: `1 1 ${SHEET_FIT.columnMin}px`, minWidth: "0" });
    column.append(...group);
    return column;
  }));
  return el;
}

/** @param {string} text @returns {HTMLElement} 見出しの下の小さな説明 */
function note(text) {
  const el = document.createElement("div");
  el.textContent = text;
  Object.assign(el.style, { color: THEME.muted, fontSize: "0.85em" });
  return el;
}
