import { visibleAt } from "./combat-fx.js";
// 描画のみ。state を読んで DOM に反映する。入力は handlers に渡し、判断は main.js が行う。
import { currentChoice } from "../core/choices.js";
import { skillReach } from "../core/skill-choice.js";
import { HERO_START_FACING } from "../data/sprites/index.js";
import { THEME } from "../data/view.js";
import { createPopupMenu } from "./popup.js";
import { createHelp } from "./help.js";
import { AMBIENT } from "../data/fx.js";
import { createFx } from "./fx.js";
import { createWindowWait } from "./window-wait.js";
import { createStairsDialog } from "./stairs.js";
import { createNushiDialog } from "./nushi-notice.js";
import { createHungerGuideDialog } from "./hunger-guide.js";
import { createBanner } from "./banner.js";
import { createLearnDialog } from "./learn.js";
import { createChoiceDialog } from "./level-choice.js";
import { createAimHint } from "./aim.js";
import { createMapViews } from "./map-view.js";
import { createMapWarpDialog } from "./map-warp.js";
import { bindBoard } from "./board-input.js";
import { createTooltip } from "@kit/tooltip";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { createEffectBar } from "./effects.js";
import { createStatusBar } from "./status-bar.js";
import { createNameEntry } from "./name-entry.js";
import { createBossBar } from "./foe-hp.js";
import { createBoard } from "./board.js";
import { createMindView } from "./hunger-mind.js";
import { createNushiOmen } from "./nushi-omen.js";
import { setSsAuraQuality } from "./ss-aura-dom.js";
import { createMonsterMenu } from "./menu.js";
import { menuSpace, slotSpace, windowSpace, markSpace } from "./menu-place.js";
import { cellNames } from "./cell-names.js";
import { createOfferDialog } from "./offer.js";
import { createAllyPanel } from "./ally-panel.js";
import { createOverlay } from "./overlay.js";
import { createNotes } from "./notes.js";
import { createScreens } from "./screens.js";
import { createTitleWindow, titleWindowPane } from "./title-window.js";
import { createExpeditionPanel } from "./expeditions.js";
import { createDex } from "./dex.js";
import { createToolbar, createTouchPad } from "./controls.js";
import { createInventory } from "./inventory.js";
import { createSkillBar } from "./skill-bar.js";
import { createAllyGrowth } from "./ally-growth.js";
import { createFootDialog } from "./foot.js";
import { createPauseMenu } from "./pause.js";
import { createPanel } from "./panel.js";
import { phrases } from "./phrase.js";
import { initKeyText } from "./key-text.js";
import { initLayout, applyLayout, layoutPlan } from "./layout.js";
import { applyUiScale, currentUiScale, pointIn } from "./ui-scale.js";
import { createLayers } from "./layers.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./render-types.js").ViewState} ViewState */
/** @typedef {import("./render-types.js").Handlers} Handlers */

/**
 * root の中に画面を作る。表示領域いっぱいに広げ、横長なら盤面の右、縦長なら盤面の下に情報パネルを置く。
 * キャラの待機アニメ・演出・ボス部屋の炎と表示領域の変化には自分で描き直す（演出は state.events から作る）。
 * 情報パネルには、よく使う操作のボタン・主人公のスキルのボタン・ログ・持ち物・仲間のカードを常に出し、設定で選べば 8 方向パッドも出す。
 * @param {HTMLElement} root
 * @param {Handlers} handlers
 * @returns {{ begin: (state: GameState, view: ViewState) => void, draw: (state: GameState, view: ViewState) => void, board: HTMLElement, menu: ReturnType<typeof createMonsterMenu>, popup: ReturnType<typeof createPopupMenu>, holding: () => boolean, acting: () => boolean, settle: () => boolean, dexBack: () => boolean, dexMove: (dir: import("@kit/grid").Dir) => boolean, titleInput: ReturnType<typeof createScreens>["titleInput"], titleSettings: (element: HTMLElement, closeAs: (kind: import("./window.js").CloseKind) => void) => void, flashTitle: () => void, flashOffer: () => void, summaryMove: (dir: import("@kit/grid").Dir) => boolean }} dexBack は図鑑の詳しいページから一覧に戻る（戻ったら true）。dexMove は図鑑のタブを左右に動かす（動いたら true）。holding は倒した演出などで終了画面を待たせているか。flashTitle は称号の札を 1 回光らせる。summaryMove は「今回獲得した実績」のボタンの間を移る

 * begin は state の演出を始める（draw と、窓を出すかの判断より先に呼ぶ）。acting は戦いの演出の間か、holding はそのために窓を待たせているか、settle は終わっていれば窓を出してから、呼ぶ前に待たせていたかを返す（GD 256 章）
 */
export function createRenderer(root, handlers) {
  // スマホで長押ししても文字の選択・コピーのメニュー・画像の保存メニューが出ないようにする（ゲームの画面に選んで写す文字はない）
  root.style.userSelect = "none";
  root.style.setProperty("-webkit-user-select", "none");
  root.style.setProperty("-webkit-touch-callout", "none");
  root.addEventListener("contextmenu", (e) => e.preventDefault());
  const showKeys = initKeyText(root);
  const main = document.createElement("div");
  const status = createStatusBar(() => handlers.onUi({ type: "openSheet", target: "player" }), handlers.playTime);
  const openAlly = (/** @type {number} */ id) => handlers.onUi({ type: "openSheet", target: id });
  const board = createBoard(() => { redrawBoard(); for (const d of [foot, stairs, offer, nushi, hunger]) d.place(); notes.place(); });
  const mind = createMindView(board.element); // 空腹の演出（GD 236 章）
  const omen = createNushiOmen(board.element); // ぬしがいる階の縁（GD 272 章）
  board.element.style.touchAction = "none";
  main.append(status.element, board.element);
  const tooltip = createTooltip({ onHold: handlers.onHold });
  tooltip.element.style.fontFamily = THEME.font;
  const popup = createPopupMenu(tooltip);
  const inventory = createInventory(tooltip, (index, x, y, slot) => {
    const at = pointIn(root, x, y);
    handlers.onUse(index, at.x, at.y, { space: slotSpace(root, tabs ? root : board.element, slot), leftOf: tabs ? null : popup.element });
  }, popup.itemMenu);
  const allies = createAllyPanel(handlers, openAlly, tooltip);
  const pad = createTouchPad(handlers.onInput);
  const panel = createPanel({ items: inventory.element, allies: allies.element, pad: pad.element, onTab: handlers.onTab });
  const effects = createEffectBar(); // 自分の一時的な効果（GD 62 章）
  const boss = createBossBar(board.element); // 大ボスの HP（GD 92 章）
  board.element.append(boss.element, effects.element);
  const growth = createAllyGrowth(root, board.element); // レベルアップの札（GD 81・240 章）
  const notes = createNotes(board, panel.latest); // 目的・ヒント・動けない理由（GD 214 章）
  const menu = createMonsterMenu({
    onAttack: handlers.onAttack, onApproach: handlers.onApproach, onSkill: handlers.onSkill,
    onSelect: handlers.onSelect,
    space: (m) => (tabs || !last ? null : menuSpace(root, board, [m, last.player])),
    onPreview: (reach) => { board.setPreview(reach); redrawBoard(); },
  }, tooltip);
  tooltip.attachArea(board.element, (x, y) => { // マスにあるものの名前（GD 27.2）
    if (!last || last.status !== "playing" || !lastView?.started) return null;
    const effect = effects.tipAt(x, y);
    if (effect) return { ...effect, text: phrases(effect.text) };
    const cell = board.cellAt(x, y);
    const names = cellNames(last, cell, menu.target());
    return names.length > 0 ? { text: phrases(names.join("\n")), rect: board.cellRect(cell) } : null;
  }, { keepWords: true });
  const help = createHelp({ onPage: handlers.onGuide });
  const dex = createDex({ onClose: handlers.onCloseDex, listen: handlers.listen });
  const space = () => (last ? windowSpace(root, board, last) : null);
  const phoneSpace = () => (tabs ? space() : null); // PC の申し出・ぬし・空腹の窓は、真ん中の上寄りのまま（GD 246 章）
  const offer = createOfferDialog({ onAnswer: handlers.onAnswer }, phoneSpace);
  const overlay = createOverlay(handlers.onUi, tooltip);
  const nushi = createNushiDialog(handlers.onCloseNushi, phoneSpace);
  const hunger = createHungerGuideDialog(handlers.onCloseHunger, phoneSpace);
  const stairs = createStairsDialog({ onDescend: handlers.onDescend, onStay: handlers.onStay, space });
  const learn = createLearnDialog({ onLearn: handlers.onLearn }, tooltip);
  const choice = createChoiceDialog({ onChoose: handlers.onChoose, onUi: handlers.onUi }, tooltip);
  const aim = createAimHint({ onCancel: handlers.onCancelAim, onUse: handlers.onConfirm }, () => tabs);
  const foot = createFootDialog({ onChoose: handlers.onFootChoose, space });
  const pause = createPauseMenu({ onChoose: handlers.onPauseChoose });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {keyof typeof import("../data/fx.js").QUALITY} */
  let quality = "normal";
  const fx = createFx({ visibility: visibleAt, reduced: () => motion.matches || quality === "light", off: () => quality === "off" });
  motion.addEventListener("change", () => { fx.clear(); redrawBoard(); });
  const wait = createWindowWait({ running: () => fx.acting(performance.now()), onEnd: handlers.onSettled });
  const showBanner = createBanner(board.element);
  const maps = createMapViews(board.element, { onOpen: () => handlers.onInput({ type: "map" }), onClose: handlers.onCloseMap, onWarp: handlers.onWarp, onSpot: handlers.onMapSpot, asking: () => Boolean(lastView?.mapAsk) });
  const mapWarp = createMapWarpDialog({ onAnswer: handlers.onMapAnswer, space: () => (lastView?.mapAsk ? markSpace(root, board.element, maps.spotRect(lastView.mapAsk)) : null) });
  const toolbar = createToolbar(handlers.onInput);
  const skillBar = createSkillBar(handlers.onInput, tooltip);
  const screens = createScreens({
    onConfirm: handlers.onConfirm, onNewGame: handlers.onNewGame, onContinue: handlers.onContinue, onCursor: () => handlers.onSelect("cursor"),
    onOpenDex: handlers.onOpenDex, onOpenGuide: () => handlers.onGuide(0), onSettings: () => handlers.onInput({ type: "sound" }),
    onRetry: handlers.onRetry, onGiveUp: handlers.onGiveUp, onExpedition: handlers.expeditions.open,
    onTitleMenu: handlers.onTitleMenu, onStartOver: handlers.onStartOver, titles: handlers.titles, onWear: handlers.onWear,
  });
  const expeditions = createExpeditionPanel(handlers.expeditions, tooltip, handlers.onSelect, handlers.onTogglePerk, handlers.onWear);
  const nameEntry = createNameEntry({ onName: handlers.onName });
  const titleWindow = createTitleWindow();
  const side = document.createElement("div");
  side.append(toolbar.element, skillBar.element, panel.element);
  root.replaceChildren(main, side, menu.element, popup.element, offer.element, stairs.element, mapWarp.element, nushi.element, hunger.element, learn.element, choice.element, foot.element, aim.element, overlay.element, pause.element, help.element, dex.element, screens.element, nameEntry.element, expeditions.element, ...Object.values(screens.askElements), titleWindow.element);
  for (const [key, element] of Object.entries({ name: nameEntry.element, help: help.element, dex: dex.element, expeditions: expeditions.element, ...screens.askElements })) titleWindow.register(/** @type {import("./title-window.js").TitlePane} */ (key), element);
  const layers = createLayers(root);
  /** @type {HTMLElement | null} */
  let settings = null;
  let settingsCloseAs = (/** @type {import("./window.js").CloseKind} */ _kind) => {};
  /** 開いている窓を後ろから順に並べ、いちばん手前だけを選べるようにする。並びは data/design.js の Z と、上の置いた順に合わせる @param {ViewState} view */
  const updateLayers = (view) => {
    /** under は、手前の窓が開いている間だけ隠れている窓か（閉じたら戻る） */
    const at = (/** @type {string} */ id, /** @type {HTMLElement | null} */ element, /** @type {Partial<import("./layers.js").Layer> & { under?: boolean }} */ more = {}) => ({ id, element, ...more });
    const inside = view.fuse ? "fuse" : view.compare ? "compare" : view.equipPick !== null ? "equip" : view.givePick ? "give" : view.sheet?.confirming ? "confirm" : view.sheet?.hand ? "hand" : "sheet";
    const kind = expeditions.element.dataset.view;
    const pane = titleWindowPane(view, handlers.expeditions.isOpen());
    const all = [
      at("map", maps.element, { soft: true }), at("mapWarp", mapWarp.element), at("offer", offer.element, { soft: true, under: Boolean(last?.offer && (view.compare || view.fuse)) }), at("stairs", stairs.element), at("nushi", nushi.element), at("hunger", hunger.element), at("foot", foot.element), at(`overlay:${inside}`, overlay.element),
      at("learn", learn.element, { soft: true }), at(view.levelAllot ? "choice:allot" : "choice", choice.element, { soft: true }), at("pause", pause.element, { under: view.pause !== null }),
      at("screens", screens.element, { base: true, back: view.started ? "never" : "always" }), at("hub", view.started ? screens.askElements.hub : null, { under: view.titleMenu === "hub", back: "always" }), at("help", help.element), at("dex", dex.element), at("settings", settings, { under: view.soundOpen }), at("name", nameEntry.element), at(`expeditions:${kind}`, expeditions.element),
      at(`title:${pane}:${kind}`, titleWindow.element, { frame: titleWindow.frame, ...(pane === "hub" ? { back: "always" } : {}) }),
    ];
    layers.update(/** @type {import("./layers.js").Layer[]} */ (all.filter(({ element, under }) => element && (under || (!element.hidden && element.style.display !== "none")))));
  };
  const parts = { root, main, status: status.element, board: board.element, side };
  initLayout(parts);
  const press = bindBoard(root, board, handlers, { ready: () => last !== null, redraw: () => redrawBoard(), onLook: tooltip.hide });
  let tabs = false;
  let inRun = false; // 表示倍率は冒険中だけ掛ける（GD 203 章）
  const layout = () => { // 大きさは表示領域だけで決める（GD 37.3）
    applyUiScale(root, inRun);
    tooltip.element.style.setProperty("zoom", String(currentUiScale()));
    const plan = layoutPlan(root.clientWidth, root.clientHeight);
    tabs = plan.tabs;
    applyLayout(parts, plan);
    panel.setTabs(tabs);
    overlay.fit();
    if (!last || !lastView) return;
    updateLists(last, lastView);
    maps.update(last, lastView.mapOpen, tabs); // 並べ方が変わると、小さい地図の場所も変わる（GD 253 章）
    mapWarp.place();
  };

  /** @type {GameState | null} */
  let last = null;
  /** @type {ViewState | null} */
  let lastView = null;
  let lastIdleFrame = -1; // 待機アニメか舞う粒のコマ
  /** 盤面と名前の表示を now の演出つきで描く */
  const redrawBoard = () => {
    if (!last) return;
    const now = performance.now();
    const frame = { ...fx.frame(now), mind: mind.frame(now, menu.isOpen() || popup.isOpen()) };
    if (frame.mind?.kind === "shiver") frame.recoil[String(frame.mind.id)] = { x: frame.mind.x, y: 0 };
    board.draw(last, fx.boardTime(now), frame, lastView?.facing ?? HERO_START_FACING, motion.matches, lastView?.foeHp, lastView?.heroLook, quality);
    showBanner(frame.banner);
  };
  /** 毎フレーム: 演出中・ボス部屋のある階は描き直し、それ以外は待機アニメのコマか景色の舞う粒のコマ（AMBIENT.frameMs）が変わったときだけ。窓を待たせた演出が終わっていたら出す */
  const tick = () => {
    requestAnimationFrame(tick); // 描画でつまずいても、次のフレームで窓を出せるように、先に頼む
    wait.check();
    const now = performance.now();
    const idleFrame = Math.floor(now / Math.min(IDLE_FRAME_MS, AMBIENT.frameMs));
    if (last && lastView?.started && (fx.busy(now) || mind.busy(now) || last.bossRoom || idleFrame !== lastIdleFrame)) redrawBoard();
    else if (!lastView?.started) screens.drawTitle(now);
    lastIdleFrame = idleFrame;
  };
  requestAnimationFrame(tick);
  /** @param {GameState} state @param {ViewState} view */
  const updateLists = (state, view) => {
    panel.update(state, { items: view.inventoryOpen, allies: view.alliesOpen, pad: view.showPad }, view.mind?.voices);
    inventory.update(state, view.inventoryOpen, !tabs);
    allies.update(state, view, tabs);
    panel.fit(state);
  };
  layout();
  new ResizeObserver(layout).observe(root);
  document.fonts?.addEventListener("loadingdone", () => { layout(); if (last) status.update(last); }); // 書体が届くと文字の幅が変わるので、収まる大きさを決め直す
  window.addEventListener("resize", layout); // 倍率が変わって中の広さが同じままのときのため

  return {
    board: board.element,
    menu,
    popup,
    holding: wait.holding, acting: wait.acting,
    settle: () => { const held = wait.holding(); wait.check(); return held; },
    dexBack: dex.back, dexMove: dex.move,
    titleInput: screens.titleInput,
    titleSettings: (element, closeAs) => { settings = element; settingsCloseAs = closeAs; titleWindow.register("sound", element); },
    summaryMove: screens.summaryMove,
    flashTitle: status.flashTitle,
    flashOffer: () => offer.flash(motion.matches || quality !== "normal"),
    begin(state, view) {
      if (inRun !== view.started) { inRun = view.started; layout(); }
      if (quality !== (view.quality ?? "normal")) {
        quality = view.quality ?? "normal";
        setSsAuraQuality(quality);
        fx.clear();
      }
      const now = performance.now();
      if (last && state !== last) {
        if (state.seed !== last.seed || state.turn < last.turn) fx.clear(); // 新しい冒険
        else fx.play(state, now, view.fxSpeed, last);
      }
      if (state !== last) { tooltip.hide(); effects.update(state); }
      wait.turn(state, view, last);
      last = state;
      lastView = view;
    },
    draw(state, view) {
      layers.remember();
      const now = performance.now();
      const held = wait.holding();
      press.check(); // 窓が開いたら、見渡すのをやめる（GD 251 章）
      showKeys(view.keys);
      notes.update(state, view);
      status.update(state);
      mind.update(state, view.mind ?? null, quality, motion.matches, now);
      boss.update(state, view.foeHp);
      if (!menu.isOpen()) board.setPreview(view.skillAim !== null && state.status === "playing" ? skillReach(state, view.skillAim) : null); // 使う前に、当たる敵と当たらない敵を見せる（GD 223 章）
      redrawBoard();
      updateLists(state, view);
      pause.update(view);
      titleWindow.show(titleWindowPane(view, handlers.expeditions.isOpen()));
      const closeKind = view.started && view.pause === null && !view.titleMenu ? "close" : "back"; // タイトルと、ひと休みや「仲間と記録」の上に重ねた窓は、1 つ前へ帰る
      help.update(view.help, view.phone, closeKind);
      dex.update(view.dexOpen, view.dex, view.collection, closeKind);
      settingsCloseAs(closeKind);
      const front = held ? null : currentChoice(state); // 戦いの演出が終わるまで、どの窓も出さない（GD 256 章）
      growth.update(state, held || front !== null || view.foot !== null, view.started);
      offer.update(state, state.bossOffer ? held : front !== "recruit" || view.compare !== null || Boolean(view.fuse));
      overlay.update(state, view);
      hunger.update(view.hungerGuide ?? null);
      nushi.update(state, view.nushi ?? null, quality === "light" || matchMedia("(prefers-reduced-motion: reduce)").matches);
      stairs.update(front !== "stairs" ? { ...state, stairsPrompt: false } : state);
      learn.update(state, view.cheerFirst || (front !== "learn" && front !== "allyPick"));
      choice.update(state, front !== "choose" && front !== "art", view.levelUp, view.levelAllot);
      aim.update(state, view.aiming, view.skillAim, view.turning);
      skillBar.update(state, view.skillAim);
      toolbar.update(state);
      foot.update(state, held || view.equipPick !== null ? null : view.foot);
      maps.update(state, view.mapOpen, tabs);
      mapWarp.update(state, view.mapOpen ? view.mapAsk ?? null : null);
      screens.update(state, view, held || Boolean(state.bossOffer), handlers.expeditions.view());
      expeditions.update(state, { dex: view.dex, highScores: view.highScores, achieved: handlers.achieved(), perksOff: handlers.perksOff(), titles: handlers.titles() });
      nameEntry.update(view);
      updateLayers(view);
      omen.update(state, view, quality, motion.matches, held || layers.isOpen());
      expeditions.settle();
      nameEntry.settle(); screens.settle();
    },
  };
}
