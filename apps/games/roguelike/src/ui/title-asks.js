// タイトルに重ねる小さな窓（GD 247 章）: 「仲間と記録」（冒険中も同じ窓。GD 252 章）と、「はじめから」で続きが消えることの確認。開いているかは view.titleMenu。描画のみ。
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { Z } from "../data/design.js";
import { DEX_TEXT } from "../data/dex.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { TITLE_TEXT } from "../data/strings.ja.js";
import { THEME } from "../data/view.js";
import { createButton, setCurrent } from "./button.js";
import { line } from "./learn.js";
import { createWindow } from "./window.js";

/** hub 「仲間と記録」 / restart 続きが消えることの確認 @typedef {"hub" | "restart"} TitleAsk */
/** @typedef {{ onOpenDex: () => void, onExpedition: (kind: import("../input/expeditions.js").OpenPanel) => void, onTitleMenu: (ask: TitleAsk | null) => void, onStartOver: () => void, onCursor: () => void }} AskHandlers */

/**
 * 2 つの窓を作る。選んでいるボタンはフォーカスと同じで、上に重ねた画面から戻っても残る。
 * @param {AskHandlers} handlers
 */
export function createTitleAsks(handlers) {
  const hub = createWindow("title-hub", { dim: true, zIndex: Z.panel, onClose: () => handlers.onTitleMenu(null) });
  const hubButtons = [
    createButton(EXPEDITION_TEXT.openStock, () => handlers.onExpedition("stock")),
    createButton(DEX_TEXT.open, () => handlers.onOpenDex()),
    createButton(ACHIEVEMENT_TEXT.title, () => handlers.onExpedition("achievements")),
    createButton(EXPEDITION_TEXT.openRecords, () => handlers.onExpedition("history")),
  ];
  for (const b of hubButtons) { b.style.flex = "none"; b.dataset.choiceSound = "open"; }
  hub.body.append(...hubButtons);

  const restart = createWindow("title-restart", { line: "alert" });
  restart.heading(TITLE_TEXT.startOver);
  const warning = line("", THEME.text);
  restart.body.append(warning);
  const restartButtons = [
    createButton(TITLE_TEXT.startOver, () => handlers.onStartOver(), { kind: "danger" }),
    createButton(TITLE_TEXT.startOverNo, () => handlers.onTitleMenu(null), { kind: "cancel", sound: "cancel" }),
  ];
  restart.actions(restartButtons);

  /** first は開いたときに選ぶボタン。確認では、押し続けた Enter で続きを消さないように「やめる」 */
  const asks = { hub: { win: hub, buttons: hubButtons, first: 0 }, restart: { win: restart, buttons: restartButtons, first: 1 } };
  /** @type {TitleAsk | null} */
  let open = null;
  let shown = false, cursor = 0;
  /** @param {number} index */
  const mark = (index) => {
    cursor = index;
    if (open) asks[open].buttons.forEach((b, i) => setCurrent(b, i === cursor));
  };
  // 押したときは、画面を開く前に覚える（指では、押してもフォーカスが移らない端末がある）
  for (const { buttons } of Object.values(asks)) buttons.forEach((b, i) => { for (const type of ["focus", "pointerdown"]) b.addEventListener(type, () => mark(i)); });

  return {
    elements: { hub: hub.element, restart: restart.element },
    /**
     * @param {TitleAsk | null} next 開いている窓 @param {boolean} front 上に何も重なっていないか @param {string} details 続きの階・Lv・ターン数
     * @param {boolean} [inRun] 冒険中か（見るだけ）
     * @param {import("./window.js").CloseKind} [closeKind] 右上のボタンの言い方（「仲間と記録」の窓）
     */
    update(next, front, details, inRun = false, closeKind = "back") {
      hub.heading(TITLE_TEXT.companions, inRun ? TITLE_TEXT.companionsInRun : TITLE_TEXT.companionsNote);
      hub.closeAs(closeKind);
      if (next !== open) { open = next; if (open) mark(asks[open].first); }
      shown = open !== null && front;
      if (open === "restart") warning.textContent = TITLE_TEXT.startOverText(details);
      hub.show(shown && open === "hub");
      restart.show(shown && open === "restart");
    },
    /** 描き直したあとに呼ぶ（それまでは背後にあるものとして選べない。ui/layers.js）: 窓の中を何も選んでいなければ（枠だけのときも）、カーソルのボタンを選ぶ */
    settle() {
      if (!shown || !open) return;
      const { win, buttons } = asks[open];
      if (document.activeElement === win.element || !win.element.contains(document.activeElement)) buttons[cursor].focus({ preventScroll: true });
    },
    /** 移動と決定。閉じるのは input/router.js @param {import("../data/keys.js").KeyAction} input @returns {boolean} 窓が受け取ったか */
    input(input) {
      if (!shown || !open) return false;
      const { buttons } = asks[open];
      if (input.type === "confirm") buttons[cursor].click();
      else if (input.type === "move" && input.dir.length === 1) {
        mark((cursor + (input.dir === "n" || input.dir === "w" ? -1 : 1) + buttons.length) % buttons.length);
        buttons[cursor].focus({ preventScroll: true });
        handlers.onCursor();
      }
      return true;
    },
  };
}
