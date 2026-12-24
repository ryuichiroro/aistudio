// 盤面の上に重ねる画面（GD 10・11 章）: ステータス（自分 / 仲間で同じ部品）、お別れの確認、入れ替えの比較と確認。描画のみ。
import { BUTTON, Z } from "../data/design.js";
import { SHEET_FIT, THEME, TEXT } from "../data/view.js";
import { createSpriteCanvas } from "@kit/pixel";
import { HERO_KIT_TEXT, heroKit } from "../data/heroes.js";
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
import { heroKitRows } from "./hero-kit.js";
import { allyNotes, playerSheet } from "./sheet-text.js";
import { createGearCompare } from "./gear-compare.js";
import { createGearList } from "./gear-list.js";
import { createAllotPanel, createAllotRow } from "./allot-panel.js";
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
import { canHand, giveView, handView } from "../input/give.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/**
 * 重ねる画面の開閉（state には入れない）。sheet はステータス画面（confirming は「お別れ」か「食べる」の確認中、hand は装備を渡す相手を選んでいる枠。GD 244 章）、compare は入れ替えの比較画面（素材にする仲間を選ぶと、上に fuse を開く。GD 177 章）。
 * equipPick は装備する相手を選んでいる持ち物の位置（"foot" は足元の装備品。GD 78 章）、givePick は使う相手を選んでいる持ち物かスキル（GD 45 章）、fuse は合成の画面（GD 176 章）。
 * @typedef {{ sheet: { target: "player" | number, confirming: "farewell" | "eat" | null, hand?: import("../core/equipment.js").EquipSlot, plan?: import("../core/allot.js").Allot } | null, compare: { open: true } | null, equipPick: number | "foot" | null, givePick: import("../input/give.js").GivePick | null, fuse?: import("../input/fuse.js").FuseView | null, heroLook?: import("../data/hero-look.js").HeroLook }} OverlayView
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
 *   | { type: "askHand", slot: import("../core/equipment.js").EquipSlot } | { type: "handTo", target: "player" | number }
 *   | { type: "allotPlan", plan: import("../core/allot.js").Allot } | { type: "allotApply" } | { type: "allotOpen" } | { type: "allotClose" }
 *   | { type: "askFuse" } | { type: "fusePick", id: number } | { type: "fusePlan", plan: import("../core/fuse.js").FusePlan } | { type: "fuseApply" }
 *   | { type: "toggleSkills" }} UiCommand confirmSheet は確認中のお別れか食べるを行う。toggleSkills は開いている仲間の「スキルを使う」を切り替える。giveUp は入れ替えずに新しい仲間をあきらめる。allotOpen・allotClose はレベルアップの選択の中の、能力ポイントを振る欄
 */

/** 仲間を失う操作（お別れ・食べる）: 窓の枠とボタンを危険の見た目にする。合成は決める操作（金。GD 244 章） @param {UiCommand} cmd */
const isFinal = (cmd) => cmd.type === "confirmSheet";
/** @param {UiCommand} cmd @returns {import("./button.js").ButtonKind} */
const kindOf = (cmd) => (isFinal(cmd) ? "danger" : cmd.type === "fuseApply" ? "decide" : "normal");

/**
 * 重ねる画面を作る。中のクリックは外へ伝えない。state か view が変わったときだけ作り直す（押している途中のボタンとスクロールの位置を保つ）。
 * @param {(cmd: UiCommand) => void} onUi
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明
 * @returns {{ element: HTMLElement, update: (state: GameState, view: OverlayView) => void, fit: () => void }} fit は表示領域が変わったときに、ステータス画面を高さに収め直す
 */
export function createOverlay(onUi, tooltip) {
  const win = createWindow("overlay", { dim: true, zIndex: Z.window, onClose: () => onUi({ type: "back" }) });
  const { element, body: rows } = win;
  const caution = note(""); // 下のボタンのすぐ上。中身を送っても動かない
  caution.style.color = THEME.text;
  win.pin([], [caution]);

  /**
   * @param {string | HTMLElement[]} title
   * @param {HTMLElement[]} body
   * @param {[string, UiCommand][]} buttons 下のボタン。やめるボタンがあれば、右上の「閉じる」を出さない
   * @param {object} [options]
   * @param {string} [options.width] 画面の幅（省くと中身に合わせる）
   * @param {boolean} [options.fitted] ステータスか: 高さに収まるように縮める
   * @param {boolean} [options.closes] 右上の「閉じる」を出すか
   * @param {string} [options.warn] 下のボタンのすぐ上に、送らずに出す文
   */
  const show = (title, body, buttons, { width = "", fitted = false, closes = false, warn = "" } = {}) => {
    const made = buttons.map(([label, cmd]) => createButton(label, () => onUi(cmd), cmd.type === "back" ? { kind: "cancel", sound: "cancel" } : { kind: kindOf(cmd) }));
    caution.textContent = warn;
    caution.style.display = warn ? "" : "none";
    win.heading(title);
    win.size("medium", !width);
    win.line(buttons.some(([, cmd]) => isFinal(cmd)) ? "alert" : "normal");
    win.closeAs(closes ? "close" : null);
    element.style.width = width;
    if (fitted && stacked && made.length > 0) { // 1 列では、下のボタンも中身といっしょに送る
      const row = document.createElement("div");
      Object.assign(row.style, { display: "flex", gap: "8px", flexWrap: "wrap" });
      row.append(...made);
      win.actions([]);
      rows.replaceChildren(...body, row);
    } else {
      win.actions(made);
      rows.replaceChildren(...body);
    }
    win.show(true);
    fitting = fitted;
    fitHeight(element, fitting, rows);
  };
  let fitting = false;
  let stacked = false; // 列が横に並ばない幅か（スマホ）
  const sheetWidth = (/** @type {number} */ max) => `min(calc(${SHEET_FIT.widthRatio * 100} * var(--vw, 1vw)), ${max}px)`;

  /**
   * 相手を選ぶボタンを縦に並べる（番号キーの案内つき）。extra はボタンの中に足す行。
   * @param {{ target: "player" | number, label: string, disabled: boolean, extra?: HTMLElement }[]} options
   * @param {"equipTo" | "giveTo" | "handTo"} type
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

  /** 外せる装備欄。渡せる相手がいれば「渡す」も出す @param {import("../core/equipment.js").Equipment} equipment @param {"player" | number} target @param {boolean} [across] */
  const gearList = (equipment, target, across) => createGearList(equipment, (slot) => onUi({ type: "unequip", target, slot }), across, lastState && canHand(lastState) ? (slot) => onUi({ type: "askHand", slot }) : undefined);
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
      fitHeight(element, fitting, rows);
    },
    /** @param {GameState} state @param {OverlayView} view */
    update(state, view) {
      shown = view;
      stacked = sheetStacked(document.documentElement.clientWidth / currentUiScale(), view.sheet?.target === "player");
      const key = JSON.stringify([view.sheet, view.compare, view.equipPick, view.givePick, view.fuse, view.heroLook, stacked]);
      if (state === lastState && key === lastView) return;
      const place = JSON.stringify([view.sheet && { ...view.sheet, plan: null }, view.compare, view.equipPick, view.givePick, view.fuse && { ...view.fuse, plan: null }]); // 仮の割り振りだけが変わったときは、スクロールの位置を保つ
      if (place !== lastPlace) { tooltip.hide(); rows.scrollTop = 0; }
      lastPlace = place;
      lastState = state;
      lastView = key;
      const playing = state.status === "playing";
      const fuse = playing && view.fuse ? fusePanel(state, view.fuse, onUi, tooltip) : null;
      if (fuse) {
        tooltip.hide();
        show(fuse.title, fuse.body, [.../** @type {[string, UiCommand][]} */ (fuse.confirm ? [[fuse.confirm, { type: "fuseApply" }]] : []), [TEXT.cancel, { type: "back" }]], { width: `min(calc(94 * var(--vw, 1vw)), ${MONSTER_CARD.sheetWidth}px)`, warn: fuse.caution });
        return;
      }
      if (playing && view.compare && state.offer) {
        const fresh = allyFromOffer(state, state.offer);
        const advice = offerAdvice(state); // クラスのロック中は出さない（GD 232 章）
        const compare = createAllyCompare(fresh, state.allies, tooltip, {
          decline: () => onUi({ type: "giveUp" }), choose: (id) => onUi({ type: "pick", id }), chooseLabel: FUSE_TEXT.pick,
          under: advice ? [ADVICE_TEXT.recommend(advice.classes.flatMap((id) => classById(id) ?? [])), ADVICE_TEXT.reasons(advice.reasons)] : [],
        });
        show(TEXT.compareTitle, [note(CARD_TEXT.compareNote), compare], [], { width: `min(calc(94 * var(--vw, 1vw)), ${MONSTER_CARD.compareWidth}px)`, closes: true });
        win.closeAs("back"); // 仲間の申し出に帰る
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
      const hand = playing && view.sheet?.hand ? handView(state, view.sheet.target, view.sheet.hand) : null;
      if (hand) {
        const who = hand.options.map((o) => {
          const extra = createGearCompare(state, hand.kind, o.target);
          if (o.reason) extra.append(warnLine(o.reason));
          return { ...o, extra };
        });
        show(hand.title, [lines([itemById(hand.kind).description, TEXT.handNote]), whoColumn(who, "handTo")], [[TEXT.cancel, { type: "back" }]]);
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
        const points = pointsLeft(state.player);
        // スマホでは 1 行にたたみ、押したら開く（仮の割り振り plan があれば開いている）
        const allot = stacked && points > 0 && !view.sheet?.plan ? createAllotRow(points, onUi) : createAllotPanel(state, view.sheet?.plan ?? {}, onUi, "var(--text-xs)");
        const gear = gearList(state.player.equipment, "player", !stacked);
        const passives = section(PLAY_TEXT.passiveTitle, createPassiveTable(sheet.passives, tooltip, stacked));
        const kit = heroKit(state.hero);
        const fight = kit ? [section(HERO_KIT_TEXT.section, heroKitRows(kit, state.player))] : [];
        const effects = effectSection(sheet.effects);
        const record = section(TEXT.sheetRecordTitle, numLines([sheet.record]));
        const body = stacked // 1 列では、よく見るものから並べる。能力ポイントは、残っているときだけ上に出す
          ? columns([summary, ...effects, ...(points > 0 ? [allot] : []), gear, passives, ...fight, ...(points > 0 ? [] : [allot]), record])
          : columns([summary, allot], [gear, passives, ...fight, ...effects, record]);
        if (!stacked) Object.assign(body.style, { display: "grid", gridTemplateColumns: `${SHEET_FIT.heroLeft}px minmax(0, 1fr)` }); // 右を広く取る
        const name = document.createElement("span");
        name.textContent = sheet.title;
        Object.assign(name.style, { marginRight: "8px", color: THEME.strong });
        show([name, ...(sheet.heroTitle ? [createTitleBadge(sheet.heroTitle)] : [])], [body], [], { width: sheetWidth(SHEET_FIT.heroWidth), fitted: true, closes: true });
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
        show(monsterName(ally), [columns([card], [gearList(ally.equipment, ally.id), section(CARD_TEXT.skills, skillRows(cardModel(ally).skills)), ...effectSection(effectLines(state, ally)), allyLines(allyNotes(ally))])], buttons, { width: sheetWidth(SHEET_FIT.allyWidth), fitted: true, closes: true });
      } else win.show(false);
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

/** @param {string} text @returns {HTMLElement} 選べない理由 */
function warnLine(text) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.color = BUTTON.warn;
  return el;
}

/** @param {string} text @returns {HTMLElement} 見出しの下の小さな説明 */
function note(text) {
  const el = document.createElement("div");
  el.textContent = text;
  Object.assign(el.style, { color: THEME.muted, fontSize: "0.86em" });
  return el;
}
