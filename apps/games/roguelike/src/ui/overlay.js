// 盤面の上に重ねる画面（GD 10・11 章）: ステータス（自分 / 仲間で同じ部品）、お別れの確認、入れ替えの比較と確認。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { PLAY_TEXT } from "../data/play-text.js";
import { allyFromOffer } from "../core/allies.js";
import { itemAt } from "../core/items.js";
import { monsterName } from "../core/monster.js";
import { itemById } from "../data/items.js";
import { EAT_ALLY } from "../data/rules.js";
import { setKeyText } from "./key-text.js";
import { CARD_TEXT, MONSTER_CARD } from "../data/monster-card.js";
import { createMonsterCard } from "./monster-card.js";
import { withoutBuff } from "./card-model.js";
import { allyNotes, playerSheet } from "./sheet-text.js";
import { createGearCompare } from "./gear-compare.js";
import { createGearList } from "./gear-list.js";
import { createAllotPanel } from "./allot-panel.js";
import { fusePanel } from "./fuse-panel.js";
import { FUSE, FUSE_TEXT } from "../data/fuse.js";
import { giveView } from "../input/give.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/**
 * 重ねる画面の開閉（state には入れない）。sheet はステータス画面（confirming は「お別れ」か「食べる」の確認中）、compare は入れ替えの比較画面（pick は別れる仲間を選んで確認中、eat は別れる代わりに食べる確認中。GD 82 章）。
 * equipPick は装備する相手を選んでいる持ち物の位置（"foot" は足元の装備品。GD 78 章）、givePick は使う相手を選んでいる持ち物かスキル（GD 45 章）、fuse は合成の画面（GD 176 章）。
 * @typedef {{ sheet: { target: "player" | number, confirming: "farewell" | "eat" | null, plan?: import("../core/allot.js").Allot } | null, compare: { pick: number | null, eat?: boolean } | null, equipPick: number | "foot" | null, givePick: import("../input/give.js").GivePick | null, fuse?: import("../input/fuse.js").FuseView | null }} OverlayView
 */
/**
 * 重ねる画面での操作。main.js が view を変えるか、action にして dispatch する。
 * @typedef {{ type: "openSheet", target: "player" | number }
 *   | { type: "back" }
 *   | { type: "askFarewell" } | { type: "askEat" }
 *   | { type: "confirmSheet" }
 *   | { type: "pick", id: number }
 *   | { type: "replace" }
 *   | { type: "giveUp" }
 *   | { type: "equipTo", target: "player" | number }
 *   | { type: "giveTo", target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("../core/equipment.js").EquipSlot }
 *   | { type: "allotPlan", plan: import("../core/allot.js").Allot } | { type: "allotApply" }
 *   | { type: "askFuse" } | { type: "fusePick", id: number } | { type: "fusePlan", plan: import("../core/fuse.js").FusePlan } | { type: "fuseApply" }
 *   | { type: "toggleSkills" }} UiCommand confirmSheet は確認中のお別れか食べるを行う。toggleSkills は開いている仲間の「スキルを使う」を切り替える。giveUp は入れ替えずに新しい仲間をあきらめる
 */

/**
 * 重ねる画面を作る。中のクリックは外へ伝えない。state か view が変わったときだけ作り直す（押している途中のボタンとスクロールの位置を保つ）。
 * @param {(cmd: UiCommand) => void} onUi
 * @param {import("@kit/tooltip").Tooltip} tooltip スキルの説明
 * @returns {{ element: HTMLElement, update: (state: GameState, view: OverlayView) => void }}
 */
export function createOverlay(onUi, tooltip) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", display: "none", zIndex: "1",
    flexDirection: "column", gap: "8px", padding: "12px 14px", width: "max-content", maxWidth: "94vw", maxHeight: "94dvh",
    overflowY: "auto", boxSizing: "border-box", background: THEME.panel, border: `1px solid ${THEME.accent}`, borderRadius: `${THEME.radius}px`,
  });
  element.dataset.dialog = "overlay";
  element.addEventListener("click", (e) => e.stopPropagation());

  /**
   * @param {string} title 空なら見出しを出さない
   * @param {HTMLElement[]} body
   * @param {[string, UiCommand][]} buttons 空なら下のボタンの列を出さない
   * @param {string} [width] 画面の幅（省くと中身に合わせる）
   */
  const show = (title, body, buttons, width = "max-content") => {
    const head = document.createElement("div");
    Object.assign(head.style, { color: THEME.accent, whiteSpace: "pre-wrap", fontSize: "1.1em" });
    head.textContent = title;
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" });
    row.append(...buttons.map(([label, cmd]) => button(label, () => onUi(cmd))));
    element.replaceChildren(...(title ? [head] : []), ...body, ...(buttons.length > 0 ? [row] : []));
    element.style.width = width;
    element.style.display = "flex";
  };

  /**
   * 入れ替え画面のカード（GD 38.2）: 新しい仲間を 1 枚と、同じ大きさにそろえた今の仲間。幅が足りなければ上下に並ぶ。
   * @param {import("../core/monster.js").Ally} fresh
   * @param {readonly import("../core/monster.js").Ally[]} allies
   * @returns {HTMLElement}
   */
  const compareCards = (fresh, allies) => {
    const cards = document.createElement("div");
    const size = MONSTER_CARD.compact; // 1 画面に収まるよう、文字と絵を少し小さく（GD 156 章）
    Object.assign(cards.style, { display: "flex", gap: "6px", flexWrap: "wrap", fontSize: size.font });
    const main = createMonsterCard(fresh, tooltip, { big: true, compact: true, heading: CARD_TEXT.fresh, action: button(CARD_TEXT.giveUp, () => onUi({ type: "giveUp" })) });
    main.style.flex = `1 1 ${size.freshMin}px`;
    const list = document.createElement("div");
    Object.assign(list.style, { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridAutoRows: "1fr", gap: "5px", flex: `2 1 ${size.listMin}px`, minWidth: "0" });
    list.append(...allies.map((a) => createMonsterCard(withoutBuff(a), tooltip, { rival: fresh, compact: true, action: button(CARD_TEXT.pick, () => onUi({ type: "pick", id: a.id })) })));
    cards.append(main, list);
    return cards;
  };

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
      const b = button(`{${i + 1}. }${o.label}`, () => onUi({ type, target: o.target }));
      b.disabled = o.disabled;
      Object.assign(b.style, { textAlign: "left", ...(o.disabled ? { color: THEME.muted, cursor: "default" } : {}) });
      if (o.extra) b.append(o.extra);
      return b;
    }));
    return column;
  };

  /** 外せる装備欄 @param {import("../core/equipment.js").Equipment} equipment @param {"player" | number} target */
  const gearList = (equipment, target) => createGearList(equipment, (slot) => onUi({ type: "unequip", target, slot }));

  /** @type {GameState | null} */
  let lastState = null;
  let lastView = "";
  let lastPlace = "";
  return {
    element,
    update(state, view) {
      const key = JSON.stringify([view.sheet, view.compare, view.equipPick, view.givePick, view.fuse]);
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
        show(fuse.title, fuse.body, [.../** @type {[string, UiCommand][]} */ (fuse.confirm ? [[fuse.confirm, { type: "fuseApply" }]] : []), [TEXT.cancel, { type: "back" }]], `min(94vw, ${MONSTER_CARD.sheetWidth}px)`);
        return;
      }
      if (playing && view.compare && state.offer) {
        const fresh = allyFromOffer(state, state.offer);
        const pick = state.allies.find((a) => a.id === view.compare?.pick);
        if (pick && view.compare.eat) {
          show(PLAY_TEXT.replaceEatConfirm(TEXT.eatConfirm(monsterName(pick), EAT_ALLY), monsterName(fresh)), [], [[PLAY_TEXT.replaceEatYes, { type: "replace" }], [TEXT.cancel, { type: "back" }]]);
          return;
        }
        if (pick) {
          const canEat = EAT_ALLY.onReplace; // 「食べて迎える」は一旦出さない（GD 98 章）
          show(TEXT.replaceConfirm(monsterName(pick), monsterName(fresh)), canEat ? [note(PLAY_TEXT.partOrEat)] : [], [
            [PLAY_TEXT.replacePart, { type: "replace" }],
            .../** @type {[string, UiCommand][]} */ (canEat ? [[PLAY_TEXT.replaceEat, { type: "askEat" }]] : []),
            [TEXT.cancel, { type: "back" }],
          ]);
          return;
        }
        show(TEXT.compareTitle, [note(CARD_TEXT.compareNote), compareCards(fresh, state.allies)], [], `min(94vw, ${MONSTER_CARD.compareWidth}px)`);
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
        show(sheet.title, [lines(sheet.lines), createAllotPanel(state, view.sheet?.plan ?? {}, onUi), gearList(state.player.equipment, "player"), lines(sheet.details)], [[TEXT.sheetClose, { type: "back" }]]);
      } else if (ally && view.sheet?.confirming) {
        const eat = view.sheet.confirming === "eat";
        const question = eat ? TEXT.eatConfirm(monsterName(ally), EAT_ALLY) : TEXT.farewellConfirm(monsterName(ally));
        show(question, eat ? [] : [note(PLAY_TEXT.partOrEat)], [
          [eat ? TEXT.eatYes : TEXT.farewellYes, { type: "confirmSheet" }],
          .../** @type {[string, UiCommand][]} */ (eat ? [] : [[TEXT.sheetEat, { type: "askEat" }]]), // 別れる前に、食べるほうも選べる（GD 82 章）
          [TEXT.cancel, { type: "back" }],
        ]);
      } else if (ally) {
        const card = createMonsterCard(ally, tooltip, { big: true, notes: allyNotes(state, ally), gear: gearList(ally.equipment, ally.id) });
        card.style.border = "none";
        card.style.padding = "0";
        /** @type {[string, UiCommand][]} */
        const buttons = state.offer ? [] : [[TEXT.sheetFarewell, { type: "askFarewell" }], [TEXT.sheetEat, { type: "askEat" }]];
        if (!state.offer && state.allies.length > 1 && (ally.fuse ?? 0) < FUSE.max) buttons.unshift([FUSE_TEXT.sheetOpen, { type: "askFuse" }]);
        buttons.unshift([TEXT.skillToggle(ally.useSkills), { type: "toggleSkills" }]);
        show("", [card], [...buttons, [TEXT.sheetClose, { type: "back" }]], `min(94vw, ${MONSTER_CARD.sheetWidth}px)`);
      } else {
        element.style.display = "none";
      }
    },
  };
}

/**
 * @param {string[]} text
 * @returns {HTMLElement}
 */
function lines(text) {
  const el = document.createElement("div");
  el.style.whiteSpace = "pre-wrap";
  el.textContent = text.join("\n");
  return el;
}

/** @param {string} text @returns {HTMLElement} 見出しの下の小さな説明 */
function note(text) {
  const el = document.createElement("div");
  el.textContent = text;
  Object.assign(el.style, { color: THEME.muted, fontSize: "0.85em" });
  return el;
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
  Object.assign(b.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, padding: "6px 12px", minHeight: "36px", cursor: "pointer",
  });
  b.addEventListener("click", onClick);
  return b;
}
