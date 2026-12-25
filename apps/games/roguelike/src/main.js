// roguelike の起動。シードを決め、入力（キー・タッチ）を reduce に、状態を描画につなぐ。
// 画面だけの状態（タイトル、持ち物・仲間一覧の開閉、メニュー、ステータス画面・比較画面、ハイスコア）もここで持つ。
import { applyDesignVars, trackFocusSource } from "./ui/design-vars.js";
import { createKeyboard } from "@kit/input";
import { recordBossMate } from "./core/boss-recruit.js";
import { reduce } from "./core/reduce.js"; import { noteNoJoin } from "./core/no-join.js";
import { randomSeed, readStart } from "./start.js";
import { updateDex } from "./core/dex.js";
import { createMapWarp } from "./input/map-warp.js";
import { openSaves } from "./input/saves.js"; import { createCollection } from "./input/collection.js";
import { PLAY_KEYS } from "./data/save-keys.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { createRenderer } from "./ui/render.js";
import { bindOutsideClose, bindOutsideNudge, closesOutside } from "./input/outside.js";
import { createGameSound } from "./ui/sound.js";
import { actionSelection } from "./ui/selection-sound.js";
import { createPause, ignoreHeldEscape } from "./input/pause.js";
import { createSettingRows } from "./ui/settings-rows.js";
import { levelUpShown } from "./ui/play-text.js";
import { canNoJoin, createControlSettingsStore, hasPlayed, noJoinOn, startControlSettings } from "./ui/control-settings.js";
import { keyHintsVisible } from "./input/key-hints.js";
import { PHONE_QUERY } from "./data/panel.js";
import { createClicks } from "./input/clicks.js";
import { createInputRouter } from "./input/router.js";
import { createAllyOrder } from "./input/order-pick.js";
import { createTitle, lastHero } from "./input/title.js";
import { createEnding } from "./input/ending.js";
import { adventureId, createExpeditionFlow } from "./input/expeditions.js";
import { recordsOf } from "./core/achievements.js";
import { nushiHere } from "./core/nushi-notice.js";
import { createAchievementCheer } from "./ui/achievement-cheer.js";
import { bossBar } from "./ui/foe-hp.js";
import { cheerFirst, omenShown } from "./ui/achievement-queue.js";
import { createAchievements } from "./input/achievements.js";
import { createNushiNotice, holdBehind } from "./input/nushi-notice.js";
import { blockWhile } from "./input/wait-block.js"; import { createNushiSign } from "./ui/nushi-notice.js";
import { createHungerGuide, createHungerMind } from "./input/hunger.js";
import { createCommands } from "./input/commands.js";
import { asksFoot, asksRest, awaitsAnswer, hasFoot, openingFoot } from "./input/foot.js";
import { stepBlock } from "./core/walk.js";
import { bumpsFoe } from "./core/command.js";
import { skillConfirms } from "./core/skill-choice.js"; import { skillAction } from "./core/art-choice.js";
import { WALK_REASON } from "./data/first-steps.js";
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
/** シードと開発用の ?debug。debug のときはハイスコアにも図鑑にも記録せず、途中セーブも使わない */
const start = readStart(location.search);

/** 操作の設定。遊んだ記録があるかを見て決めるので、ほかの保存を書く前に読む */
const controlStore = createControlSettingsStore();
const played = hasPlayed(undefined, PLAY_KEYS);
const settings = startControlSettings(controlStore);
/** 保存先。旧キーからの引っ越しもここで済むので、ほかの保存を読む前に開く。図鑑は開発用の ?debug では読むだけで保存しない */
const stores = openSaves({ useRun: !start.debug && !start.hasSeed });
const { scores, clock, tip, dex: dexStore, guide: guideStore, expeditions: expeditionStore } = stores;
const { saved, runIds, supports: runSupports } = stores.run.load();
// ダンジョン時間（GD 56 章）は冒険中の操作のたびに進める
for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, () => clock.tick(), { capture: true });

const root = getRoot();
applyDesignVars();
trackFocusSource();
const phone = matchMedia(PHONE_QUERY).matches;
/** 実績（GD 188 章）: 冒険とは別のキー */
const achievements = createAchievements({ store: stores.achievements, records: recordsOf(expeditionStore.load(), scores.load(), dexStore.load(), saved), enabled: !start.debug, played, runIds, runSupports, clears: () => expeditionStore.load().clears, onEarned: (ids) => cheer.show(ids) });
/** 設定「仲間にしない」が働くか（GD 258 章） */
const noJoin = () => noJoinOn(settings, achievements.done());
/** @param {import("./core/reduce.js").GameState | null} run 途中セーブ（null は消す） */
const saveRun = (run) => { if (!run) achievements.flush(); stores.run.save(run, achievements.earned(), achievements.supports()); };
window.addEventListener("pagehide", achievements.flush);
/** 新しい冒険。初めての人は仲間のクラスがロックされている（GD 220 章） @param {number} seed */
const newGame = (seed) => achievements.fresh(start.newGame(seed, lastHero(stores.heroLook)));
let state = achievements.equip(saved ?? newGame(start.firstSeed())); const collection = createCollection({ store: stores.collection, enabled: !start.debug, saves: { run: saved, clears: expeditionStore.load().clears, defeats: stores.defeats.load() } }); // 図鑑のマップと曲（GD 269 章）
const expeditions = createExpeditionFlow({ store: expeditionStore, defeats: stores.defeats, hero: () => lastHero(stores.heroLook), resumable: () => view.resumable, viewOnly: () => view.started, achieved: achievements.done, dungeons: achievements.dungeons, slots: achievements.departSlots, stockLevel: achievements.stockLevel, stockLimit: achievements.stockLimit, classLocked: achievements.classLocked, onStock: (stock) => { state = achievements.checkStock(state, stock); ending.refreshAchievements(); }, state: () => state, redraw, select, enabled: !start.debug, onBossMate: (mate) => { view.dex = recordBossMate(view.dex, mate); dexStore.save(view.dex); } });
/** @type {import("./ui/render.js").ViewState} */
const view = {
  tip: null, notice: null, started: false, highScores: scores.load(), lastRank: -1, retry: false, runTime: null, inventoryOpen: false, alliesOpen: false, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null, fxSpeed: 1, aiming: null, skillAim: null, turning: false, levelUp: null, levelAllot: null, mapOpen: false, soundOpen: false, pause: null, resumable: saved !== null,
  help: null, dexOpen: false, dex: dexStore.load(), get collection() { return collection.now(); }, showPad: settings.showPad, foeHp: settings.foeHp, quality: settings.quality, keys: keyHintsVisible(settings.keyHints, phone), phone, naming: null, heroName: null, foot: null, facing: HERO_START_FACING,
};
const order = createAllyOrder({ state: () => state, view, achieved: achievements.done, windowOpen: () => frontOpen(), commit: (ids) => handleInput({ type: "allyOrder", ids }), redraw, select });
const screen = createRenderer(root, {
  order, onTab: () => { if (order.active()) { order.stop(); redraw(); } },
  onHold: () => tip.held(),
  onSelect: select,
  onBoardClick: (cell, left, top, touch) => { if (view.cheerFirst) cheer.close(); else clicks.board(cell, left, top, touch); if (order.active()) redraw(); }, // メニューが開いたら、順番選びをやめる
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onApproach: (id) => clicks.approach(id), canLook: () => clicks.look(),
  onSkill(slot, dir, target) {
    screen.menu.close();
    if (dir === undefined && target === undefined) commands.chooseSkill(slot, true); // 相手を選ぶスキルなら相手選びへ
    else if (view.started && state.status === "playing") dispatch(skillAction(state, slot, { dir, target }));
  },
  onUse: (index, left, top, from) => { clicks.item(index, left, top, from); if (order.active()) redraw(); },
  onUi: (cmd) => { if (!view.nushi && !view.hungerGuide) commands.handleUi(cmd); },
  onAnswer: (choice) => commands.offerPick.choose(choice),
  onSettled() { block.release(); redraw(); roared = false; },
  onDescend: () => dispatch({ type: "descend" }),
  onChoose: (index) => commands.levelPick.choose(index),
  onLearn: (forget) => dispatch(!state.skillOffer && state.allyPick ? { type: "allyPick", index: forget } : { type: "learn", forget }),
  onCloseNushi: () => closeNushi(),
  onCloseHunger: (open) => closeHunger(open),
  onStay: () => dispatch({ type: "stay" }),
  onFootChoose: (i) => commands.chooseFoot(i),
  onPauseChoose: (i) => pause.choose(i),
  onCancelAim: () => { view.aiming = view.skillAim = null; view.turning = false; redraw(); },
  onCloseMap: () => mapWarp.close(),
  onWarp: (index) => mapWarp.warp(index), onMapSpot: (at) => mapWarp.ask(at), onMapAnswer: (go) => mapWarp.answer(go),
  onGuide: openGuide,
  onOpenDex: () => { closeMenus(); view.dexOpen = true; redraw(); },
  onCloseDex: () => { view.dexOpen = false; redraw(); }, listen: { play: (id) => sound.listen.play(id), stop: () => sound.listen.stop(), playing: () => sound.listen.playing(), silent: () => sound.listen.silent() },
  onInput: handleInput,
  playTime: () => clock.seconds() ?? view.runTime,
  onConfirm: () => handleInput({ type: "confirm" }),
  onRetry: () => { select("depart"); ending.retry(); },
  onGiveUp: () => ending.giveUp(),
  expeditions,
  achieved: achievements.done,
  perksOff: achievements.off,
  onTogglePerk: (id) => { if (!achievements.toggle(id)) select("blocked"); else if (!view.started) state = achievements.equip(state); redraw(); },
  titles: achievements.titles,
  onWear: wear,
  onTitleMenu: (ask) => { view.titleMenu = ask; redraw(); },
  onStartOver: () => title.startOver(),
  onNewGame: () => title.restart(),
  onContinue: () => { if (!view.started && view.resumable) title.confirm(); },
  onName: (name) => title.name(name),
});
const closeMenus = () => { screen.menu.close(); screen.popup.close(); };
const commands = createCommands({ state: () => state, view, dispatch, redraw, closeMenus, select, autoPickup: () => changeSettings({ itemStep: "auto" }), holding: () => screen.holding(), flashOffer: () => screen.flashOffer() });
const title = createTitle({ // タイトル・名前・終了画面の流れ（GD 58 章）
  view, redraw, select, names: stores.heroName, looks: stores.heroLook, state: () => state, setState: (s) => { state = achievements.equip(s); }, fresh: () => newGame(randomSeed()), discard: () => saveRun(null), keep: () => saveRun(state),
  beforeNew: expeditions.beforeNew,
  onBegin(resumed) {
    achievements.begin(resumed); view.resumed = resumed;
    if (!start.debug && !state.adventureId) {
      state = { ...state, adventureId: adventureId() };
      saveRun(state);
    }
    if (noJoin()) state = noteNoJoin(state); collection.enter(state.theme);
    clock.begin(state.seed, resumed);
    if (!start.debug && !guideStore.load().seen) view.help = 0; // 初めてなら遊び方を開く（GD 49 章）
  },
});
const ending = createEnding({ view, redraw, clock, state: () => state, setState: (s) => { state = achievements.equip(s); }, save: saveRun, scores: start.debug ? null : scores, onClear: expeditions.cleared, onDefeat: expeditions.defeated, earned: achievements.earned });
const clicks = createClicks({
  state: () => state, dispatch, input: handleInput, screen, select, notice, chooseItem: (i) => commands.chooseItem(i), aiming: () => view.aiming !== null || view.skillAim !== null || view.turning, confirming: () => view.skillAim !== null && skillConfirms(state.player.skills[view.skillAim]?.id),
  face(cell) { const f = faceToward(view.facing, state.player, cell); if (f !== view.facing) { view.facing = f; redraw(); } },
  canAct: () => view.started && !screen.holding() && state.status === "playing" && !commands.overlayOpen() && !view.mapOpen && !view.soundOpen && view.help === null && !view.dexOpen && !view.titleMenu && !awaitsAnswer(state) && !view.foot && !view.nushi && !view.hungerGuide && view.pause === null,
});
/** 操作の設定を変えて保存する @param {Partial<import("./ui/control-settings.js").ControlSettings>} change */
const changeSettings = (change) => { Object.assign(settings, change); view.showPad = settings.showPad; view.foeHp = settings.foeHp; view.quality = settings.quality; controlStore.save(settings); redraw(); };
const settingRows = createSettingRows(changeSettings, phone, () => title.rename(), leave);
/** 冒険中のメニュー（GD 198 章） */
const pause = createPause({ view, redraw, select, actions: { settings: () => { view.soundOpen = true; redraw(); }, help: () => openGuide(0), records: () => { view.titleMenu = "hub"; redraw(); }, leave } });
const sound = createGameSound(root, { onClose: () => { view.soundOpen = false; redraw(); }, lead: settingRows.lead, extra: settingRows.elements, onSong: collection.hear });
screen.titleSettings(sound.element, sound.closeAs);
const cheer = createAchievementCheer(root, screen.board, { busy: () => screen.holding() || omenShown(state) || bossBar(state) !== null || nushiHere(state), first: () => cheerFirst(state, cheer.pending()), held: () => screen.holding() || commands.overlayOpen() || view.help !== null || view.soundOpen || view.dexOpen || Boolean(view.titleMenu) || view.pause !== null || view.mapOpen, onDone: redraw, ended: () => state.status !== "playing", play: () => sound.play("achievement", sound.joinLeft()), wear: (id) => { const worn = wear(id); if (worn) screen.flashTitle(); return worn; } }); // 実績達成のお知らせ（GD 197 章）
/** ぬしの知らせ（GD 225 章）。近づいた警告などが同じ音を鳴らしたばかりなら、重ねて鳴らさない */
const nushi = createNushiNotice({ state: () => state, view, overlayOpen: commands.overlayOpen, dispatch, later: screen.acting, onOpen() { closeMenus(); if (!roared) sound.play("bossAppear"); } });
let roared = false;
/** 満腹度の案内の窓と、空腹の演出（GD 236 章）。?debug では、見たことを保存しない */
const frontOpen = () => commands.overlayOpen() || Boolean(view.nushi || view.hungerGuide || view.cheerFirst) || screen.menu.isOpen() || screen.popup.isOpen(), windowOpen = () => frontOpen() || screen.holding();
const hungerSeen = tip.window("hunger");
let hungerShown = false;
const hungerGuide = createHungerGuide({ state: () => state, view, busy: windowOpen, later: screen.acting, memory: start.debug ? { seen: () => hungerShown, mark: () => { hungerShown = true; } } : hungerSeen, onOpen: () => { clicks.stop(); } });
const hungerMind = createHungerMind({ state: () => state, view, busy: windowOpen, play: (name, delay) => sound.play(name, delay) });
/** @param {boolean} open 続けて持ち物を開くか */
function closeHunger(open) {
  const { food } = view.hungerGuide ?? {};
  if (!hungerGuide.close()) return;
  view.inventoryOpen = false;
  redraw();
  if (open && food) handleInput({ type: "inventory" });
  else select("cancel");
}
const nushiSign = createNushiSign(closeSign);
screen.board.querySelector("[data-bar=tip]")?.before(nushiSign.element);
function closeNushi() { const closed = nushi.close(); if (closed) select("cancel"); return closed; }
function closeSign() { const open = nushi.closeSign(); if (open && !view.nushiSign) select("cancel"); return open; }
const mapWarp = createMapWarp({ state: () => state, view, dispatch, redraw, select });
/** 入力を、開いている画面に合わせて振り分ける */
const route = createInputRouter({ state: () => state, setState: (s) => { state = s; }, view, screen, clicks, commands, expeditions, ending, title, pause, order, achieved: achievements.done, save: saveRun, dispatch, redraw, select, closeMenus, mapWarp, openGuide, closeNushi, closeSign, closeHunger, closeCheer: () => cheer.close() });
/** 称号を名乗る（GD 221 章）。ターンは進まない @param {string | null} id null は称号なし @returns {boolean} 名乗れたか */
function wear(id) {
  if (!achievements.wear(id)) { select("blocked"); return false; }
  state = achievements.titled(state);
  select("confirm");
  redraw();
  return true;
}
/** @param {import("./ui/selection-sound.js").SelectionSound} kind */
function select(kind) { sound.selection.request(kind); }
/** 操作ヒントを出すか */
const tipsOn = () => settings.tips && !start.debug;
function redraw() { sound.selection.flush(); // 決定音は、描き終わるのを待たせない
  view.keys = keyHintsVisible(settings.keyHints, phone);
  view.cheerFirst = view.started && cheerFirst(state, cheer.pending());
  view.noticeDue = false;
  screen.begin(state, view); // 演出を先に始め、窓を出すか待たせるかを決める（GD 256 章）
  nushi.update(); hungerGuide.update(); hungerMind.update();
  commands.levelPick.update();
  order.sync();
  view.tip = tip(state, view, tipsOn(), settings.bumpAttack, settings.itemStep === "auto");
  nushiSign.update(state, view.nushiSign ?? null);
  sound.update(state, view.started, view.soundOpen && !view.naming); // 設定の窓の開閉。手前の窓は screen.draw が決めるので、先に済ませる
  settingRows.update(settings, view.heroName, view.started && state.status === "playing", canNoJoin(achievements.done()));
  screen.draw(state, view);
  commands.offerPick.update();
}

/**
 * action を reduce に渡し、変わったら描き直す。冒険が終わったら記録する（倒れてやり直せるなら、選んでから。GD 96 章）。
 * @param {Action} action
 */
function dispatch(action) {
  if (!view.started || screen.holding()) return;
  if (action.type === "move") action = { ...action, pickup: settings.itemStep === "auto", bump: settings.bumpAttack }; else if (action.type === "skill") action = { ...action, pickup: settings.itemStep === "auto" }; // 設定は action に載せる（GD 35.4・35.5）
  if (noJoin()) action = { ...action, noJoin: true };
  const facing = facingAfter(view.facing, action, state);
  const turned = facing !== view.facing;
  view.facing = facing;
  if (tip.stops(state, action, tipsOn())) { select("blocked"); redraw(); return; } // 構えている敵へ初めてぶつかる前に、対処を出す（GD 228 章）
  const next = reduce(state, action);
  if (next !== state && (action.type === "equip" || action.type === "wear")) tip.equipped(next, tipsOn());
  const choice = actionSelection(state, next, action);
  if (choice) select(choice);
  if (next === state) {
    const why = action.type === "move" && !awaitsAnswer(state) ? stepBlock(state, action.dir) : null;
    if (why) notice(WALK_REASON[why]);
    else if ((action.type === "move" && !awaitsAnswer(state) && bumpsFoe(state, action.dir) && tip.bumped(state, tipsOn())) || turned) redraw();
    return;
  }
  const ended = state.status === "playing" && next.status !== "playing";
  if (choice !== "blocked") sound.effects(state, next, action, view.fxSpeed);
  const dex = updateDex(view.dex, state, next);
  if (dex !== view.dex) { view.dex = dex; if (!start.debug) dexStore.save(dex); } collection.enter(next.theme);
  if (next.status === "playing") {
    view.levelUp = levelUpShown(view.levelUp, state, next);
    if (asksRest(state, next) || asksFoot(state, next, action, settings.itemStep)) view.foot = openingFoot(next, true, settings.itemStep);
  }
  if (view.foot && !hasFoot(next)) view.foot = null; // 階を移った・なくなった
  state = achievements.check(next, dex);
  clock.tick();
  if (state.status === "playing") saveRun(state);
  if (ended) {
    cheer.drop();
    ending.ended();
    closePanels();
  } else if (state.status === "cleared") ending.refreshAchievements(); // 大ボスの申し出への返事で達成した分
  roared = state.events.some((e) => e.kind === "danger" || e.kind === "bossRoom");
  redraw();
  roared = roared && screen.holding(); // 待たせた窓が出るまで覚えておく
}
/** セーブしてタイトルへ（設定と冒険中のメニューから。GD 90 章） */
function leave() { cheer.drop(); closePanels(); view.soundOpen = false; clock.pause(); title.leave(); }
/** 冒険が終わった・タイトルに戻る: 開いている画面と自動移動をすべてやめる */
function closePanels() {
  view.inventoryOpen = view.alliesOpen = view.turning = view.mapOpen = false;
  view.notice = null;
  view.sheet = view.fuse = view.compare = view.equipPick = view.givePick = view.aiming = view.skillAim = view.foot = view.levelUp = view.levelAllot = view.pause = view.mapAsk = null;
  closeMenus();
  clicks.stop();
}
/** 遊び方の章を開く。null なら閉じて、見たことを覚える（GD 49 章） @param {number | null} page */
function openGuide(page) {
  if (page === null) guideStore.save({ seen: true });
  view.help = page;
  redraw();
}
/** キー・パッド・ボタンの列・スワイプ・クリックのメニューの入力 @param {KeyAction} input */
function handleInput(input) { if (screen.holding()) return; notice(null); route(input); }
/** 動けない・止まった理由を盤面の下に出す。次の操作で消える（GD 214 章） @param {string | null} text */
function notice(text) {
  if (view.notice === text) return;
  view.notice = text;
  redraw();
}
ignoreHeldEscape(window, () => view.started && state.status === "playing"); const block = blockWhile(window, () => screen.settle());
holdBehind(window, () => Boolean(view.nushi || view.hungerGuide));
createKeyboard(KEY_BINDINGS).subscribe(handleInput);
bindOutsideNudge(document, { front: () => commands.offerPick.front(), nudge: () => screen.flashOffer() });
bindOutsideClose(document, { canClose: () => closesOutside(state, view, { expeditions: expeditions.isOpen(), registering: expeditions.isRegistering(), overlay: commands.overlayOpen() }), close: () => handleInput({ type: "close" }) });
document.addEventListener("click", () => { if (screen.menu.isOpen() || screen.popup.isOpen()) sound.selection.suggest("cancel"); closeMenus(); });
redraw();
root.dataset.ready = "true";
