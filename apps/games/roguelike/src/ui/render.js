import { visibleAt } from "./combat-fx.js";
// 描画のみ。state を読んで DOM に反映する。入力は handlers に渡し、判断は main.js が行う。
import { currentChoice } from "../core/choices.js";
import { HERO_START_FACING } from "../data/sprites/index.js";
import { THEME, TOUCH, BANNER } from "../data/view.js";
import { createPopupMenu } from "./popup.js";
import { createHelp } from "./help.js";
import { FX_COLORS, AMBIENT } from "../data/fx.js";
import { createFx } from "./fx.js";
import { createStairsDialog } from "./stairs.js";
import { createLearnDialog } from "./learn.js";
import { createChoiceDialog } from "./level-choice.js";
import { createLevelUpDialog } from "./level-up.js";
import { createAimHint } from "./aim.js";
import { createMapViews } from "./map-view.js";
import { SWIPE_THRESHOLD } from "../data/keys.js";
import { createSwipe } from "@kit/input";
import { createTooltip } from "@kit/tooltip";
import { IDLE_FRAME_MS } from "../data/sprites/index.js";
import { createEffectBar } from "./effects.js";
import { createStatusBar } from "./status-bar.js";
import { createNameEntry } from "./name-entry.js";
import { createBossBar } from "./foe-hp.js";
import { createBoard } from "./board.js";
import { setSsAuraQuality } from "./ss-aura-dom.js";
import { createMonsterMenu } from "./menu.js";
import { cellNames } from "./cell-names.js";
import { createOfferDialog, createAllyCards } from "./allies.js";
import { allyOrderStatus } from "../core/ally-order.js";
import { createOverlay } from "./overlay.js";
import { TIP_RULES } from "../data/tips.js";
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
import { initKeyText, setKeyText } from "./key-text.js";
import { initLayout, applyLayout, layoutPlan } from "./layout.js";
import { applyUiScale, currentUiScale, pointIn } from "./ui-scale.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/**
 * 画面だけの状態（state には入れない）。fxSpeed は次の演出の早送りの倍率（押しっぱなしなら 1 より大きい）
 * aiming は投げる向きを選んでいる持ち物の位置、skillAim は向きを選んでいる主人公のスキルの枠（選んでいなければ null）、turning は向きだけ変えるところか（GD 35.4）、levelUp は主人公のレベルアップの画面の中身（GD 35.1。閉じるまでほかの確認を出さない）
 * inventoryOpen・alliesOpen は I・P で選んだ状態（強調する）、pause は冒険中のメニューで選んでいる番目（閉じていれば null。GD 198 章）、help は開いている遊び方の章（閉じていれば null。GD 49 章）、dexOpen は図鑑（dex はその記録。GD 31 章）、showPad は 8 方向パッドを出すか、foeHp は敵の HP バーを出すか（GD 92 章）、keys はキーの表示を出すか、phone はスマホか（GD 37.1）、naming は名前の画面（first 初めての冒険の前 / rename 設定から。閉じていれば null）、heroName は決めた名前（まだなら null、空は「あなた」。GD 58 章）
 * @typedef {import("./screens.js").ScreenView & import("./overlay.js").OverlayView & { tip: string | null, inventoryOpen: boolean, alliesOpen: boolean, fxSpeed: number, aiming: number | null, skillAim: number | null, turning: boolean, levelUp: import("./play-text.js").LevelUpView | null, foot: import("../input/foot.js").FootView | null, mapOpen: boolean, soundOpen: boolean, pause: number | null, help: number | null, dexOpen: boolean, dex: import("../core/dex.js").Dex, showPad: boolean, quality?: keyof typeof import("../data/fx.js").QUALITY, foeHp: boolean, keys: boolean, phone: boolean, naming: "first" | "rename" | null, heroName: string | null, heroLook?: import("../data/hero-look.js").HeroLook, facing: import("@kit/grid").Dir }} ViewState
 */
/**
 * @typedef {object} Handlers
 * @property {(cell: import("@kit/grid").Point, left: number, top: number) => void} onBoardClick 盤面のマスと、root 内のクリック位置
 * @property {import("./selection-sound.js").Select} onSelect 選択結果の通知
 * @property {(id: number) => void} onAttack メニューで攻撃を選んだ
 * @property {(id: number) => void} onApproach メニューで離れた相手に近づくを選んだ
 * @property {(slot: number, dir: import("@kit/grid").Dir | undefined) => void} onSkill 敵のメニューでスキルを選んだ（GD 27.1）
 * @property {(index: number, left: number, top: number) => void} onUse 持ち物をクリックした（root 内の位置）
 * @property {(page: number | null) => void} onGuide 遊び方の章を開いた（null は閉じた。GD 49 章）
 * @property {() => void} onOpenDex タイトル画面で図鑑を開いた
 * @property {() => void} onCloseDex 図鑑を閉じた
 * @property {(cmd: import("./overlay.js").UiCommand) => void} onUi ステータス画面・比較画面の操作（上部の表示・仲間のカードのクリックで開く）
 * @property {(accept: boolean) => void} onAnswer 仲間の申し出に答えた
 * @property {() => void} onDescend 階段の確認で進む
 * @property {(index: number) => void} onChoose レベルアップの選択肢を選ぶ（GD 47 章）
 * @property {(forget: number | null) => void} onLearn スキルを忘れる選択（null は覚えない）
 * @property {() => void} onCloseLevelUp レベルアップの画面を閉じた
 * @property {() => void} onStay 階段の確認でとどまる
 * @property {(index: number) => void} onFootChoose 足元の画面で選んだ（選択肢の番目）
 * @property {(index: number) => void} onPauseChoose 冒険中のメニューで選んだ（項目の番目。GD 198 章）
 * @property {() => void} onCancelAim 投げる向きの選択をやめる
 * @property {() => void} onCloseMap 全体マップの「閉じる」か地図の外を押した
 * @property {(index: number) => void} onWarp 全体マップで道しるべを選んだ（GD 53 章）
 * @property {() => void} onNewGame タイトルで「はじめる」を選んだ
 * @property {() => void} onContinue タイトルで「続きから」を選んだ
 * @property {(name: string | null, look?: import("../data/hero-look.js").HeroLook) => void} onName 名前を決めた（null は戻る。GD 58 章）
 * @property {(input: import("../data/keys.js").KeyAction) => void} onInput パッド・ボタンの列・盤面のスワイプ（キー入力と同じ扱い）
 * @property {() => number | null} playTime 今の冒険のプレイ時間（秒。GD 65 章）
 * @property {() => void} onRetry 倒れて、最後に触れた道しるべからやり直す（GD 96 章）
 * @property {() => void} onGiveUp やり直さずに終わる
 * @property {ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>} expeditions クリア記録とストックの操作
 * @property {() => readonly string[]} achieved 達成済みの実績の id
 * @property {() => readonly string[]} perksOff 効果を OFF にした実績の id
 * @property {(id: string) => void} onTogglePerk 実績の効果の ON / OFF を押した（GD 199 章）
 * @property {() => void} onConfirm 終了画面をタップした
 */

/**
 * root の中に画面を作る。表示領域いっぱいに広げ、横長なら盤面の右、縦長なら盤面の下に情報パネルを置く。
 * キャラの待機アニメ・演出・ボス部屋の炎と表示領域の変化には自分で描き直す（演出は state.events から作る）。
 * 情報パネルには、よく使う操作のボタン・主人公のスキルのボタン・ログ・持ち物・仲間のカードを常に出し、設定で選べば 8 方向パッドも出す。
 * @param {HTMLElement} root
 * @param {Handlers} handlers
 * @returns {{ draw: (state: GameState, view: ViewState) => void, menu: ReturnType<typeof createMonsterMenu>, popup: ReturnType<typeof createPopupMenu>, holding: () => boolean, dexBack: () => boolean, titleInput: ReturnType<typeof createScreens>["titleInput"], titleSettings: (element: HTMLElement) => void }} dexBack は図鑑の詳しいページから一覧に戻る（戻ったら true）。holding は倒した演出などで終了画面を待たせているか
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
  /** @param {number} id */
  const openAlly = (id) => handlers.onUi({ type: "openSheet", target: id });
  const board = createBoard(() => redrawBoard());
  board.element.style.touchAction = "none";
  main.append(status.element, board.element);
  const tooltip = createTooltip();
  const inventory = createInventory(tooltip, (index, x, y) => {
    const at = pointIn(root, x, y);
    handlers.onUse(index, at.x, at.y);
  });
  const allyCards = createAllyCards(openAlly, (id) => handlers.onInput({ type: "tactic", id }), (id, target) => handlers.onInput({ type: "allyOrder", id, target }), tooltip);
  const pad = createTouchPad(handlers.onInput);
  const panel = createPanel({ items: inventory.element, allies: allyCards.element, pad: pad.element });
  const effects = createEffectBar(); // 自分の一時的な効果（GD 62 章）
  const growth = createAllyGrowth(); // 仲間のレベルアップ（GD 81 章）
  const boss = createBossBar(board.element); // 大ボスの HP（GD 92 章）
  const tip = document.createElement("div");
  tip.dataset.bar = "tip";
  tip.setAttribute("role", "status");
  Object.assign(tip.style, { padding: "4px 8px", background: THEME.panel, color: THEME.accent, borderLeft: "3px solid " + THEME.accent });
  const notes = document.createElement("div");
  Object.assign(notes.style, { position: "absolute", left: "0", right: "0", bottom: "0", pointerEvents: "none" });
  notes.append(tip, panel.latest);
  board.element.append(boss.element, notes, effects.element, growth.element);
  const menu = createMonsterMenu({
    onAttack: handlers.onAttack, onApproach: handlers.onApproach, onSkill: handlers.onSkill,
    onSelect: handlers.onSelect,
    onPreview: (cells) => { board.setPreview(cells); redrawBoard(); },
  }, tooltip);
  tooltip.attachArea(board.element, (x, y) => { // マスにあるものの名前（GD 27.2）
    if (!last || last.status !== "playing" || !lastView?.started) return null;
    const effect = effects.tipAt(x, y);
    if (effect) return effect;
    const cell = board.cellAt(x, y);
    const names = cellNames(last, cell);
    return names.length > 0 ? { text: names.join("\n"), rect: board.cellRect(cell) } : null;
  });
  const popup = createPopupMenu(tooltip);
  const help = createHelp({ onPage: handlers.onGuide });
  const dex = createDex({ onClose: handlers.onCloseDex });
  const offer = createOfferDialog({ onAnswer: handlers.onAnswer, onFuse: () => handlers.onUi({ type: "askFuse" }) });
  const overlay = createOverlay(handlers.onUi, tooltip);
  const stairs = createStairsDialog({ onDescend: handlers.onDescend, onStay: handlers.onStay });
  const learn = createLearnDialog({ onLearn: handlers.onLearn }, tooltip);
  const choice = createChoiceDialog({ onChoose: handlers.onChoose });
  const levelUp = createLevelUpDialog({ onClose: handlers.onCloseLevelUp, onUi: handlers.onUi });
  const aim = createAimHint({ onCancel: handlers.onCancelAim });
  const foot = createFootDialog({ onChoose: handlers.onFootChoose });
  const pause = createPauseMenu({ onChoose: handlers.onPauseChoose });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {keyof typeof import("../data/fx.js").QUALITY} */
  let quality = "normal";
  const fx = createFx({ visibility: visibleAt, reduced: () => motion.matches || quality === "light", off: () => quality === "off" });
  motion.addEventListener("change", () => { fx.clear(); redrawBoard(); });
  const banner = document.createElement("div");
  Object.assign(banner.style, {
    position: "absolute", left: "0", right: "0", top: "38%", textAlign: "center", pointerEvents: "none", display: "none",
    color: FX_COLORS.banner, fontWeight: "bold", textShadow: `0 0 6px ${THEME.background}, 0 0 2px ${THEME.background}`,
  });
  board.element.append(banner);
  const maps = createMapViews(board.element, { onOpen: () => handlers.onInput({ type: "map" }), onClose: handlers.onCloseMap, onWarp: handlers.onWarp });
  const toolbar = createToolbar(handlers.onInput);
  const skillBar = createSkillBar(handlers.onInput, tooltip);
  const screens = createScreens({
    onConfirm: handlers.onConfirm, onNewGame: handlers.onNewGame, onContinue: handlers.onContinue, onCursor: () => handlers.onSelect("cursor"),
    onOpenDex: handlers.onOpenDex, onOpenGuide: () => handlers.onGuide(0), onSettings: () => handlers.onInput({ type: "sound" }),
    onRetry: handlers.onRetry, onGiveUp: handlers.onGiveUp, onExpedition: handlers.expeditions.open,
  });
  const expeditions = createExpeditionPanel(handlers.expeditions, tooltip, handlers.onSelect, handlers.onTogglePerk);
  const nameEntry = createNameEntry({ onName: handlers.onName });
  const titleWindow = createTitleWindow(() => handlers.onInput({ type: "close" }));
  const side = document.createElement("div");
  side.append(toolbar.element, skillBar.element, panel.element);
  root.replaceChildren(main, side, menu.element, popup.element, offer.element, stairs.element, learn.element, choice.element, foot.element, levelUp.element, aim.element, overlay.element, pause.element, help.element, dex.element, screens.element, nameEntry.element, expeditions.element, titleWindow.element);
  titleWindow.register("name", nameEntry.element);
  titleWindow.register("help", help.element);
  titleWindow.register("dex", dex.element);
  titleWindow.register("expeditions", expeditions.element);
  const parts = { root, main, status: status.element, board: board.element, side };
  initLayout(parts);
  createSwipe(board.element, { threshold: SWIPE_THRESHOLD }).subscribe((dir) => {
    swipedAt = performance.now();
    handlers.onInput({ type: "move", dir });
  });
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
    if (last && lastView) updateLists(last, lastView);
  };

  /** @type {GameState | null} */
  let last = null;
  /** スワイプの直後に来るクリックは無視する（スワイプを敵のクリックと取り違えない） */
  let swipedAt = -Infinity;
  board.element.addEventListener("click", (e) => {
    if (!last) return;
    e.stopPropagation();
    if (performance.now() - swipedAt < TOUCH.swipeClickGuardMs) return;
    const at = pointIn(root, e.clientX, e.clientY);
    handlers.onBoardClick(board.cellAt(e.clientX, e.clientY), at.x, at.y);
  });
  /** @type {ViewState | null} */
  let lastView = null;
  let lastIdleFrame = -1; // 待機アニメか舞う粒のコマ
  let wasHolding = false;
  /** 盤面と名前の表示を now の演出つきで描く */
  const redrawBoard = () => {
    if (!last) return;
    const now = performance.now();
    const frame = fx.frame(now);
    board.draw(last, fx.boardTime(now), frame, lastView?.facing ?? HERO_START_FACING, motion.matches, lastView?.foeHp, lastView?.heroLook, quality);
    banner.style.display = frame.banner ? "block" : "none";
    if (frame.banner) {
      banner.textContent = frame.banner.text;
      banner.style.color = frame.banner.color;
      banner.style.fontSize = `${Math.round(board.element.clientWidth * Math.min(BANNER.widthRatio, BANNER.lineRatio / frame.banner.text.length))}px`;
      banner.style.opacity = String(frame.banner.t < BANNER.fadeFrom ? 1 : (1 - frame.banner.t) / (1 - BANNER.fadeFrom));
    }
  };
  /** 毎フレーム: 演出中・ボス部屋のある階は描き直し、それ以外は待機アニメのコマか景色の舞う粒のコマ（AMBIENT.frameMs）が変わったときだけ。終了画面の待ちが明けたら出す */
  const tick = () => {
    const now = performance.now();
    const idleFrame = Math.floor(now / Math.min(IDLE_FRAME_MS, AMBIENT.frameMs));
    if (last && lastView?.started && (fx.busy(now) || last.bossRoom || idleFrame !== lastIdleFrame)) redrawBoard();
    else if (!lastView?.started) screens.drawTitle(now);
    lastIdleFrame = idleFrame;
    const holding = fx.holding(now);
    if (wasHolding && !holding && last && lastView) {
      screens.update(last, lastView, Boolean(last.bossOffer), handlers.expeditions.view());
      if (last.bossOffer) offer.update(last, false); // 倒した演出のあとに、大ボスの申し出（GD 184 章）
    }
    wasHolding = holding;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  /** @param {GameState} state @param {ViewState} view */
  const updateLists = (state, view) => {
    panel.update(state, { items: view.inventoryOpen, allies: view.alliesOpen });
    inventory.update(state, view.inventoryOpen, !tabs);
    allyCards.update(state, view.alliesOpen, !tabs, allyOrderStatus(handlers.achieved(), state.allies.length, state));
  };
  layout();
  new ResizeObserver(layout).observe(root);
  window.addEventListener("resize", layout); // 倍率が変わって中の広さが同じままのときのため

  return {
    menu,
    popup,
    holding: () => fx.holding(performance.now()),
    dexBack: dex.back,
    titleInput: screens.titleInput,
    titleSettings: (element) => titleWindow.register("sound", element),
    draw(state, view) {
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
      last = state;
      lastView = view;
      showKeys(view.keys);
      tip.hidden = !view.tip;
      if (view.tip) setKeyText(tip, TIP_RULES.label + "　" + view.tip);
      status.update(state);
      boss.update(state, view.foeHp);
      redrawBoard();
      updateLists(state, view);
      pad.element.style.display = view.showPad ? "flex" : "none";
      pause.update(view);
      const expeditionOpen = handlers.expeditions.isOpen();
      const titlePane = titleWindowPane(view, expeditionOpen);
      titleWindow.show(titlePane);
      main.inert = side.inert = titlePane !== null;
      screens.element.inert = view.soundOpen || view.help !== null || view.dexOpen || view.naming !== null || expeditionOpen;
      help.update(view.help, view.phone);
      dex.update(view.dexOpen, view.dex);
      const held = view.levelUp !== null; // レベルアップの画面を閉じるまで、ほかの確認は待つ
      levelUp.update(view.levelUp, state);
      const front = held ? null : currentChoice(state);
      growth.update(state, held || front !== null || view.foot !== null);
      offer.update(state, state.bossOffer ? fx.holding(now) : front !== "recruit" || view.compare !== null || Boolean(view.fuse));
      overlay.update(state, view);
      stairs.update(front !== "stairs" ? { ...state, stairsPrompt: false } : state);
      learn.update(state, front !== "learn" && front !== "allyPick");
      choice.update(state, front !== "choose");
      aim.update(state, view.aiming, view.skillAim, view.turning);
      skillBar.update(state, view.skillAim);
      toolbar.update(state);
      foot.update(state, held || view.equipPick !== null ? null : view.foot);
      maps.update(state, view.mapOpen);
      screens.update(state, view, fx.holding(now) || Boolean(state.bossOffer), handlers.expeditions.view());
      expeditions.update(state, { dex: view.dex, highScores: view.highScores, achieved: handlers.achieved(), perksOff: handlers.perksOff() });
      nameEntry.update(view);
    },
  };
}
