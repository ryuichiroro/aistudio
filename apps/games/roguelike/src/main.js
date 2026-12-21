// roguelike の起動。シードを決め、入力（キー・タッチ）を reduce に、状態を描画につなぐ。
// 画面だけの状態（タイトル、持ち物・仲間一覧の開閉、メニュー、ステータス画面・比較画面、ハイスコア）もここで持つ。
import { createKeyboard } from "@kit/input";
import { createStore } from "@kit/storage";
import { recordBossMate } from "./core/boss-recruit.js";
import { reduce } from "./core/reduce.js";
import { randomSeed, readStart } from "./start.js";
import { isHighScoreList } from "./core/highscores.js";
import { emptyDex, isDex, updateDex } from "./core/dex.js";
import { DEX_STORE } from "./data/dex.js";
import { warpBlocked } from "./core/waypoints.js";
import { HIGH_SCORES } from "./data/rules.js";
import { createRunSave } from "./input/run-save.js";
import { GUIDE_STORE } from "./data/guide.js";
import { FX } from "./data/fx.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { createRenderer } from "./ui/render.js";
import { bindOutsideClose, closesOutside } from "./input/outside.js";
import { createTips } from "./input/tips.js";
import { createGameSound } from "./ui/sound.js";
import { actionSelection } from "./ui/selection-sound.js";
import { createPause, ignoreHeldEscape } from "./input/pause.js";
import { createSettingRows } from "./ui/settings-rows.js";
import { levelUpView } from "./ui/play-text.js";
import { createControlSettingsStore, loadControlSettings } from "./ui/control-settings.js";
import { keyHintsVisible } from "./input/key-hints.js";
import { PHONE_QUERY } from "./data/panel.js";
import { createClicks } from "./input/clicks.js";
import { guideStep, isGuideSeen } from "./input/guide.js";
import { createHeroNameStore, createHeroLookStore, createTitle } from "./input/title.js";
import { createEnding } from "./input/ending.js";
import { adventureId, createExpeditionFlow, createExpeditionStore } from "./input/expeditions.js";
import { recordsOf } from "./core/achievements.js";
import { bossesCleared } from "./core/expeditions.js";
import { reorderAllies } from "./core/ally-order.js";
import { createAchievementCheer } from "./ui/achievement-cheer.js";
import { createAchievements, createAchievementStore } from "./input/achievements.js";
import { createRunClock } from "./input/run-clock.js";
import { createCommands } from "./input/commands.js";
import { asksFoot, asksRest, awaitsAnswer, hasFoot, openingFoot } from "./input/foot.js";
import { facingAfter, faceToward } from "./ui/facing.js";
import { HERO_START_FACING } from "./data/sprites/index.js";
/** @typedef {import("./core/reduce.js").Action} Action */
/** @typedef {import("./data/keys.js").KeyAction} KeyAction */
/** @typedef {import("./core/highscores.js").ScoreEntry} ScoreEntry */
/**
 * アプリのルート要素を取得する。
 * @returns {HTMLElement}
 */
function getRoot() {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app not found");
  return root;
}
const scores = createStore({
  key: HIGH_SCORES.key, version: HIGH_SCORES.version, defaults: /** @type {ScoreEntry[]} */ ([]), validate: isHighScoreList,
});
/** シードと開発用の ?debug。debug のときはハイスコアにも図鑑にも記録せず、途中セーブも使わない */
const start = readStart(location.search);
const newGame = start.newGame;

/** 図鑑（GD 31 章）: 冒険とは別のキー。開発用の ?debug では読むだけで保存しない */
const dexStore = createStore({ key: DEX_STORE.key, version: DEX_STORE.version, defaults: emptyDex(), validate: isDex });

const useSave = !start.debug && !start.hasSeed;
const saves = createRunSave(useSave);
const { saved, runIds } = saves.load();
/** ダンジョン時間（GD 56 章）: 冒険中の操作のたびに進める */
const clock = createRunClock({ persist: useSave });
for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, () => clock.tick(), { capture: true });

/** 遊び方を見たか（GD 49 章） */
const guideStore = createStore({ key: GUIDE_STORE.key, version: GUIDE_STORE.version, defaults: { seen: false }, validate: isGuideSeen });

const tip = createTips();
const controlStore = createControlSettingsStore();
const settings = loadControlSettings(controlStore);
const root = getRoot();
const phone = matchMedia(PHONE_QUERY).matches;
let state = saved ?? newGame(start.firstSeed());
const expeditionStore = createExpeditionStore();
/** 実績（GD 188 章）: 冒険とは別のキー */
const achievements = createAchievements({ store: createAchievementStore(), records: recordsOf(expeditionStore.load(), scores.load(), dexStore.load(), saved), enabled: !start.debug, runIds, onEarned: (ids) => cheer.show(ids) });
/** @param {import("./core/reduce.js").GameState | null} run 途中セーブ（null は消す） */
const saveRun = (run) => saves.save(run, achievements.earned());
state = achievements.equip(state);
const expeditions = createExpeditionFlow({ store: expeditionStore, achieved: achievements.done, dungeons: achievements.dungeons, slots: achievements.departSlots, stockLevel: achievements.stockLevel, onStock: (stock) => { state = achievements.checkStock(state, stock); ending.refreshAchievements(); }, state: () => state, redraw, select, enabled: !start.debug, onBossMate: (mate) => { view.dex = recordBossMate(view.dex, mate); dexStore.save(view.dex); } });
/** @type {import("./ui/render.js").ViewState} */
const view = {
  tip: null, started: start.direct, highScores: scores.load(), lastRank: -1, retry: false, runTime: null, inventoryOpen: false, alliesOpen: false, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null, fxSpeed: 1, aiming: null, skillAim: null, turning: false, levelUp: null, mapOpen: false, soundOpen: false, pause: null, resumable: saved !== null,
  help: null, dexOpen: false, dex: dexStore.load(), showPad: settings.showPad, foeHp: settings.foeHp, quality: settings.quality, keys: keyHintsVisible(settings.keyHints, phone), phone, naming: null, heroName: null, foot: null, facing: HERO_START_FACING,
};
/** 押しっぱなしの判定: 直前の入力とその時刻 */
let lastInput = { key: "", at: -Infinity };
const screen = createRenderer(root, {
  onSelect: select,
  onBoardClick: (cell, left, top) => clicks.board(cell, left, top),
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onApproach: (id) => clicks.approach(id),
  onSkill(slot, dir) {
    screen.menu.close();
    if (dir === undefined) commands.chooseSkill(slot); // 相手を選ぶスキルなら相手選びへ
    else if (view.started && state.status === "playing") dispatch({ type: "skill", slot, dir });
  },
  onUse: (index, left, top) => clicks.item(index, left, top),
  onUi: (cmd) => commands.handleUi(cmd),
  onAnswer: (accept) => commands.answer(accept),
  onDescend: () => dispatch({ type: "descend" }),
  onChoose: (index) => dispatch({ type: "choose", index }),
  onLearn: (forget) => dispatch(!state.skillOffer && state.allyPick ? { type: "allyPick", index: forget } : { type: "learn", forget }),
  onStay: () => dispatch({ type: "stay" }),
  onFootChoose: (i) => commands.chooseFoot(i),
  onPauseChoose: (i) => pause.choose(i),
  onCancelAim: () => { view.aiming = view.skillAim = null; view.turning = false; redraw(); },
  onCloseLevelUp: () => { view.levelUp = null; redraw(); },
  onCloseMap: () => { view.mapOpen = false; redraw(); },
  onWarp: warp,
  onGuide: openGuide,
  onOpenDex: () => { closeMenus(); view.dexOpen = true; redraw(); },
  onCloseDex: () => { view.dexOpen = false; redraw(); },
  onInput: handleInput,
  playTime: () => clock.seconds() ?? view.runTime,
  onConfirm: () => handleInput({ type: "confirm" }),
  onRetry: () => ending.retry(),
  onGiveUp: () => ending.giveUp(),
  expeditions,
  achieved: achievements.done,
  perksOff: achievements.off,
  onTogglePerk: (id) => { if (!achievements.toggle(id)) select("blocked"); else if (!view.started) state = achievements.equip(state); redraw(); },
  onNewGame: () => title.restart(),
  onContinue: () => { if (!view.started && view.resumable) title.confirm(); },
  onName: (name, look) => title.name(name, look),
});
const closeMenus = () => { screen.menu.close(); screen.popup.close(); };
const commands = createCommands({ state: () => state, view, dispatch, redraw, closeMenus, select });
const title = createTitle({ // タイトル・名前・終了画面の流れ（GD 58 章）
  view, redraw, names: createHeroNameStore(), looks: createHeroLookStore(), state: () => state, setState: (s) => { state = achievements.equip(s); }, fresh: () => newGame(randomSeed()), discard: () => saveRun(null), keep: () => saveRun(state),
  beforeNew: expeditions.beforeNew,
  onBegin(resumed) {
    achievements.begin(resumed);
    if (!start.debug && !state.adventureId) {
      state = { ...state, adventureId: adventureId() };
      saveRun(state);
    }
    clock.begin(state.seed, resumed);
    if (!start.debug && !guideStore.load().seen) view.help = 0; // 初めてなら遊び方を開く（GD 49 章）
  },
});
const ending = createEnding({ view, redraw, clock, state: () => state, setState: (s) => { state = achievements.equip(s); }, save: saveRun, scores: start.debug ? null : scores, onClear: expeditions.cleared, earned: achievements.earned });
const clicks = createClicks({
  state: () => state, dispatch, input: handleInput, screen, select, chooseItem: (i) => commands.chooseItem(i), aiming: () => view.aiming !== null || view.skillAim !== null || view.turning,
  face(cell) { const f = faceToward(view.facing, state.player, cell); if (f !== view.facing) { view.facing = f; redraw(); } },
  canAct: () => view.started && state.status === "playing" && !commands.overlayOpen() && !view.mapOpen && !view.soundOpen && view.help === null && !view.dexOpen && !awaitsAnswer(state) && !view.foot && !view.levelUp && view.pause === null,
});
const settingRows = createSettingRows((change) => { Object.assign(settings, change); view.showPad = settings.showPad; view.foeHp = settings.foeHp; view.quality = settings.quality; controlStore.save(settings); redraw(); }, phone, () => title.rename(), leave);
/** 冒険中のメニュー（GD 198 章） */
const pause = createPause({ view, redraw, select, actions: { settings: () => { view.soundOpen = true; redraw(); }, help: () => openGuide(0), dex: () => { view.dexOpen = true; redraw(); }, leave } });
const sound = createGameSound(root, { onClose: () => { view.soundOpen = false; redraw(); }, lead: settingRows.lead, extra: settingRows.elements });
screen.titleSettings(sound.element);
const cheer = createAchievementCheer(root, { holding: screen.holding, quality: () => settings.quality ?? "normal", play: () => sound.play("achievement") }); // 実績達成のお祝い（GD 197 章）
/** @param {import("./data/sound.js").SelectionSound} kind */
function select(kind) { sound.selection.request(kind); }
function redraw() {
  view.keys = keyHintsVisible(settings.keyHints, phone);
  view.tip = tip(state, view, settings.tips && !start.debug);
  screen.draw(state, view);
  sound.update(state, view.started, view.soundOpen && !view.naming);
  settingRows.update(settings, view.heroName, view.started && state.status === "playing");
}

/**
 * action を reduce に渡し、変わったら描き直す。冒険が終わったら記録する（倒れてやり直せるなら、選んでから。GD 96 章）。
 * @param {Action} action
 */
function dispatch(action) {
  if (!view.started) return;
  if (action.type === "move") action = { ...action, pickup: settings.itemStep === "auto", bump: settings.bumpAttack }; // 設定は action に載せる（GD 35.4・35.5）
  const facing = facingAfter(view.facing, action, state);
  const turned = facing !== view.facing;
  view.facing = facing;
  const next = reduce(state, action);
  const choice = actionSelection(state, next, action);
  if (choice) select(choice);
  if (next === state) { if (turned) redraw(); return; }
  const ended = state.status === "playing" && next.status !== "playing";
  if (choice !== "blocked") sound.effects(state, next, action, view.fxSpeed);
  const dex = updateDex(view.dex, state, next);
  if (dex !== view.dex) { view.dex = dex; if (!start.debug) dexStore.save(dex); }
  if (next.status === "playing") {
    view.levelUp = levelUpView(next.events) ?? view.levelUp;
    if (asksRest(state, next) || (settings.itemStep === "ask" && asksFoot(state, next, action))) view.foot = openingFoot(next, true);
  }
  if (view.foot && !hasFoot(next)) view.foot = null; // 階を移った・なくなった
  state = achievements.check(next, next.events.some((e) => e.kind === "defeat" && e.boss) ? bossesCleared(dex) : undefined);
  clock.tick();
  if (state.status === "playing") saveRun(state);
  if (ended) {
    ending.ended();
    closePanels();
  }
  redraw();
}
/** セーブしてタイトルへ（設定と冒険中のメニューから。GD 90 章） */
function leave() { closePanels(); view.soundOpen = false; clock.pause(); title.leave(); }
/** 冒険が終わった・タイトルに戻る: 開いている画面と自動移動をすべてやめる */
function closePanels() {
  view.inventoryOpen = view.alliesOpen = view.turning = view.mapOpen = false;
  view.sheet = view.fuse = view.compare = view.equipPick = view.givePick = view.aiming = view.skillAim = view.foot = view.levelUp = view.pause = null;
  closeMenus();
  clicks.stop();
}
/** 全体マップから index 番目の道しるべへ飛ぶ。飛べなければ地図を開いたまま（理由は地図に出ている） @param {number} index */
function warp(index) {
  if (warpBlocked(state, index)) { select("blocked"); return; }
  view.mapOpen = false;
  dispatch({ type: "warp", index });
}
/** 遊び方の章を開く。null なら閉じて、見たことを覚える（GD 49 章） @param {number | null} page */
function openGuide(page) {
  if (page === null) guideStore.save({ seen: true });
  view.help = page;
  redraw();
}
/**
 * キー・パッド・ボタンの列・スワイプ・クリックのメニューの入力。どれも自動移動を止める。
 * @param {KeyAction} input
 */
function handleInput(input) {
  const walked = clicks.stop();
  const key = JSON.stringify(input);
  const now = performance.now();
  view.fxSpeed = key === lastInput.key && now - lastInput.at < FX.fastForward.repeatWindowMs ? FX.fastForward.speed : 1;
  lastInput = { key, at: now };
  if (expeditions.isOpen()) { expeditions.input(input); return; }
  if (view.naming) { if (input.type === "close") { select("cancel"); title.name(null); } return; }
  if (view.started && state.bossOffer) { if (!screen.holding()) commands.answerInput(input); return; }
  const ended = view.started && state.status !== "playing";
  if (ended && (input.type === "confirm" || (view.achievementSummaryOpen && input.type === "close")) &&
    !view.soundOpen && !view.dexOpen && view.help === null) {
    if (screen.holding() || expeditions.askRegistration()) return;
    const choice = view.retry ? "confirm" : "cancel";
    ending.confirm(title.confirm);
    select(choice);
    return;
  }
  if (view.achievementSummaryOpen) return;
  if (view.levelUp) { // レベルアップの画面: 閉じる操作だけ（ターンは進まない）
    if (input.type === "confirm" || input.type === "close") { select("cancel"); view.levelUp = null; redraw(); }
    return;
  }
  if (view.help !== null) {
    const page = guideStep(view.help, input);
    if (page !== view.help) { select(page === null ? "cancel" : "cursor"); openGuide(page); }
    else if (input.type === "slot" || (input.type === "move" && (input.dir === "e" || input.dir === "w"))) select("blocked");
    return;
  }
  if (view.soundOpen || view.dexOpen) { // 設定画面と図鑑: 閉じる操作だけ（ボタンは画面の中）。図鑑の詳しいページでは、閉じると一覧に戻る
    if (view.dexOpen && input.type === "close" && screen.dexBack()) { select("cancel"); return; }
    if (input.type === (view.soundOpen ? "sound" : "dex") || input.type === "close") { select("cancel"); view.soundOpen = view.dexOpen = false; redraw(); }
    return;
  }
  if (view.pause !== null && !["dex", "help", "sound"].includes(input.type)) { pause.input(input); return; }
  if (input.type === "dex") { select("confirm"); closeMenus(); view.dexOpen = true; redraw(); return; }
  if (input.type === "help") { select("confirm"); closeMenus(); openGuide(0); return; }
  if (input.type === "sound") { select("confirm"); closeMenus(); view.soundOpen = true; redraw(); return; }
  if (!view.started) { screen.titleInput(input); return; }
  if (view.mapOpen) { // 全体マップの表示中: 閉じる操作と、番号キーで道しるべへ飛ぶ
    if (input.type === "map" || input.type === "close") { select("cancel"); view.mapOpen = false; redraw(); }
    else if (input.type === "slot") warp(input.index);
    return;
  }
  if (view.aiming !== null) { // 投げる向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）
    const index = view.aiming;
    if (input.type === "move") { view.aiming = null; dispatch({ type: "use", index, dir: input.dir }); redraw(); }
    else if (input.type === "close") { select("cancel"); view.aiming = null; redraw(); }
    return;
  }
  if (view.turning) { // 向きだけ変える: 移動の入力が向き、閉じるか X でやめる（ターンを使わない）
    if (input.type === "move") view.facing = input.dir;
    if (input.type === "move" || input.type === "close" || input.type === "turn") { select(input.type === "move" ? "confirm" : "cancel"); view.turning = false; redraw(); }
    return;
  }
  if (view.foot && view.equipPick === null && !awaitsAnswer(state)) { commands.footInput(input); return; } // 足元の画面（GD 26.2）
  if (view.skillAim !== null) { // スキルの向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）
    const slot = view.skillAim;
    if (input.type === "move") { view.skillAim = null; dispatch({ type: "skill", slot, dir: input.dir }); redraw(); }
    else if (input.type === "close") { select("cancel"); view.skillAim = null; redraw(); }
    return;
  }
  if (state.skillOffer || state.levelChoice || state.allyPick) { commands.learnInput(input); return; }
  if (commands.overlayOpen()) { // 重ねた画面の操作だけ受け付ける
    if (input.type === "close" || (input.type === "status" && view.sheet?.target === "player")) commands.handleUi({ type: "back" });
    else if (input.type === "slot") commands.chooseGive(input.index);
    else if (input.type === "confirm" && view.fuse) commands.handleUi({ type: "fuseApply" });
    else if (input.type === "confirm" && view.sheet?.confirming) commands.handleUi({ type: "confirmSheet" });
    return;
  }
  if (state.offer && input.type !== "close" && input.type !== "confirm") return;
  switch (input.type) {
    case "status": commands.handleUi({ type: "openSheet", target: "player" }); return;
    case "map": select("confirm"); closeMenus(); view.mapOpen = true; redraw(); return;
    case "inventory":
    case "allies": {
      const key = input.type === "inventory" ? "inventoryOpen" : "alliesOpen";
      view[key] = !view[key];
      select(view[key] ? "confirm" : "cancel");
      redraw();
      return;
    }
    case "slot":
      if (view.inventoryOpen) commands.chooseItem(input.index);
      else if (view.alliesOpen && state.allies[input.index]) commands.cycleTactic(state.allies[input.index].id); // P のあと番号キー: その仲間の作戦
      else if (view.alliesOpen) select("blocked");
      return;
    case "tactic": commands.cycleTactic(input.id); return;
    case "allyOrder": {
      if (input.target === undefined) return;
      const next = reorderAllies(state, achievements.done(), input.id, input.target);
      if (next === state) { select("blocked"); return; }
      state = next;
      saveRun(state);
      select("confirm");
      redraw();
      return;
    }
    case "attack": // 向いている方の隣を攻撃（GD 35.4）
      closeMenus(); dispatch({ type: "attack", dir: view.facing }); return;
    case "turn": closeMenus(); commands.toggleTurn(); return;
    case "foot": closeMenus(); commands.openFoot(); return;
    case "skill": closeMenus(); commands.chooseSkill(input.slot); return;
    case "close":
      if (state.offer) { dispatch({ type: "recruit", accept: false }); return; }
      if (state.stairsPrompt) { dispatch({ type: "stay" }); return; }
      if (view.inventoryOpen || view.alliesOpen || screen.menu.isOpen() || screen.popup.isOpen()) select("cancel");
      else if (!walked && state.status === "playing") { pause.open(); return; } // 閉じるものがなければメニュー（歩いていたら止まるだけ）
      closeMenus();
      view.inventoryOpen = view.alliesOpen = false;
      redraw();
      return;
    case "confirm":
      if (state.offer) commands.answer(true);
      else dispatch({ type: "descend" });
      return;
    default:
      closeMenus();
      dispatch(input);
  }
}
ignoreHeldEscape(window);
createKeyboard(KEY_BINDINGS).subscribe(handleInput);
bindOutsideClose(document, { canClose: () => closesOutside(state, view, { expeditions: expeditions.isOpen(), registering: expeditions.isRegistering(), overlay: commands.overlayOpen() }), close: () => handleInput({ type: "close" }) });
document.addEventListener("click", () => { if (screen.menu.isOpen() || screen.popup.isOpen()) sound.selection.suggest("cancel"); closeMenus(); });
if (start.direct) clock.begin(state.seed, false);
redraw();
root.dataset.ready = "true";
