// roguelike の起動。シードを決め、入力（キー・タッチ）を reduce に、状態を描画につなぐ。
// 画面だけの状態（タイトル、持ち物・仲間一覧の開閉、メニュー、ステータス画面・比較画面、ハイスコア）もここで持つ。
import { createKeyboard } from "@kit/input";
import { createStore } from "@kit/storage";
import { createGame, reduce } from "./core/reduce.js";
import { addHighScore, isHighScoreList, scoreEntry } from "./core/highscores.js";
import { emptyDex, isDex, updateDex } from "./core/dex.js";
import { DEX_STORE } from "./data/dex.js";
import { NUSHI } from "./data/nushi.js";
import { isSavedGame } from "./core/save.js";
import { DEBUG_BOSS, FLOORS, HIGH_SCORES, SAVE } from "./data/rules.js";
import { FX } from "./data/fx.js";
import { THEMES } from "./data/themes/index.js";
import { UNIQUE_MIDBOSSES } from "./data/midbosses.js";
import { BOSS_CHOICES } from "./data/bosses.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { createRenderer } from "./ui/render.js";
import { createGameSound } from "./ui/sound.js";
import { createPadSettingRow, createToggleRow } from "./ui/controls.js";
import { createControlSettingsStore, loadControlSettings } from "./ui/control-settings.js";
import { TEXT } from "./data/view.js";
import { createClicks } from "./input/clicks.js";
import { createCommands } from "./input/commands.js";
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

/**
 * URL の ?seed= があればそれを、なければランダムなシードを使う。
 * @returns {number}
 */
function chooseSeed() {
  const fromUrl = Number.parseInt(new URLSearchParams(location.search).get("seed") ?? "", 10);
  return Number.isFinite(fromUrl) ? fromUrl >>> 0 : randomSeed();
}

/** @returns {number} */
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

const scores = createStore({
  key: HIGH_SCORES.key, version: HIGH_SCORES.version, defaults: /** @type {ScoreEntry[]} */ ([]), validate: isHighScoreList,
});
/** ?debug=boss: ボス部屋の入口から始める開発用。?debug=theme-<id>: その景色の階から始める（GD 22.3）。?debug=midboss-<種族 id>: その中ボスの部屋の入口から始める（GD 24 章）。?debug=boss-<種族 id>: その大ボスで ?debug=boss と同じく始める（GD 25 章）。?debug=nushi: ぬしが出やすい（GD 32 章）。どちらもハイスコアに記録せず、途中セーブも使わない */
const debugParam = new URLSearchParams(location.search).get("debug") ?? "";
const debugTheme = debugParam.startsWith("theme-") ? THEMES.find((t) => t.id === debugParam.slice("theme-".length)) ?? null : null;
const debugMidboss = debugParam.startsWith("midboss-") ? UNIQUE_MIDBOSSES.find((u) => u.species === debugParam.slice("midboss-".length)) ?? null : null;
const debugBossId = debugParam.startsWith("boss-") && BOSS_CHOICES.includes(debugParam.slice("boss-".length)) ? debugParam.slice("boss-".length) : undefined;
const debugNushi = debugParam === "nushi"; // ぬしが出やすい（GD 32 章。NUSHI.debugScale 倍）
const debugBoss = debugParam === "boss" || debugBossId !== undefined || debugTheme !== null || debugMidboss !== null || debugNushi;

/**
 * 新しい冒険の state。
 * @param {number} seed
 */
function newGame(seed) {
  if (debugNushi) return createGame(seed, { nushiScale: NUSHI.debugScale });
  if (debugTheme) return createGame(seed, { startFloor: debugTheme.floors[0], theme: debugTheme.id });
  if (debugMidboss) return createGame(seed, { startFloor: debugMidboss.floors.min, startLevel: debugMidboss.floors.min + DEBUG_BOSS.midbossLevelBonus, midboss: debugMidboss.species, nearMidboss: true });
  return debugBoss ? createGame(seed, { startFloor: FLOORS.last, startLevel: DEBUG_BOSS.level, nearBoss: true, boss: debugBossId }) : createGame(seed);
}

/** 図鑑（GD 31 章）: 冒険とは別のキー。開発用の ?debug では読むだけで保存しない */
const dexStore = createStore({ key: DEX_STORE.key, version: DEX_STORE.version, defaults: emptyDex(), validate: isDex });

/** 途中セーブ: 毎ターンの冒険の state（終わったら null）。?seed= と ?debug=boss のときは使わない */
const saves = createStore({ key: SAVE.key, version: SAVE.version, defaults: /** @type {import("./core/reduce.js").GameState | null} */ (null), validate: (v) => v === null || isSavedGame(v) });
const useSave = !debugBoss && !new URLSearchParams(location.search).has("seed");
const saved = useSave ? saves.load() : null;

const controlStore = createControlSettingsStore();
const settings = loadControlSettings(controlStore);
const root = getRoot();
let state = saved ?? newGame(chooseSeed());
/** @type {import("./ui/render.js").ViewState} */
const view = {
  started: false, highScores: scores.load(), lastRank: -1, inventoryOpen: false, alliesOpen: false, sheet: null, compare: null, equipPick: null, fxSpeed: 1, aiming: null, skillAim: null, mapOpen: false, soundOpen: false, resumable: saved !== null,
  helpOpen: false, dexOpen: false, dex: dexStore.load(), showPad: settings.showPad, foot: null, facing: HERO_START_FACING,
};
/** 押しっぱなしの判定: 直前の入力とその時刻 */
let lastInput = { key: "", at: -Infinity };

const screen = createRenderer(root, {
  onBoardClick: (cell, left, top) => clicks.board(cell, left, top),
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onApproach: (id) => clicks.approach(id),
  onSkill(slot, dir) {
    screen.menu.close();
    if (view.started && state.status === "playing") dispatch({ type: "skill", slot, dir });
  },
  onUse: (index, left, top) => clicks.item(index, left, top),
  onUi: (cmd) => commands.handleUi(cmd),
  onAnswer: (accept) => commands.answer(accept),
  onDescend: () => dispatch({ type: "descend" }),
  onLearn: (forget) => dispatch({ type: "learn", forget }),
  onStay: () => dispatch({ type: "stay" }),
  onFootChoose: (i) => commands.chooseFoot(i),
  onCancelAim: () => { view.aiming = view.skillAim = null; redraw(); },
  onCloseMap: () => { view.mapOpen = false; redraw(); },
  onCloseHelp: () => { view.helpOpen = false; redraw(); },
  onOpenDex: () => { closeMenus(); view.dexOpen = true; redraw(); },
  onCloseDex: () => { view.dexOpen = false; redraw(); },
  onInput: handleInput,
  onConfirm: () => handleInput({ type: "confirm" }),
  onNewGame() { // 保存した続きを捨てて新しい冒険を始める
    saves.save(null);
    state = newGame(randomSeed());
    view.facing = HERO_START_FACING;
    view.resumable = false;
    handleInput({ type: "confirm" });
  },
});
const closeMenus = () => { screen.menu.close(); screen.popup.close(); };
const commands = createCommands({ state: () => state, view, dispatch, redraw, closeMenus });
const clicks = createClicks({
  state: () => state, dispatch, input: handleInput, screen, chooseItem: (i) => commands.chooseItem(i), aiming: () => view.aiming !== null || view.skillAim !== null,
  face(cell) { const f = faceToward(view.facing, state.player, cell); if (f !== view.facing) { view.facing = f; redraw(); } },
  canAct: () => view.started && state.status === "playing" && !commands.overlayOpen() && !view.mapOpen && !view.soundOpen && !view.helpOpen && !view.dexOpen && !state.skillOffer && !view.foot,
});
const padRow = createPadSettingRow(() => { view.showPad = settings.showPad = !settings.showPad; controlStore.save(settings); redraw(); });
const pickupRow = createToggleRow(TEXT.autoPickupSetting, TEXT.onOff, () => { settings.autoPickup = !settings.autoPickup; controlStore.save(settings); redraw(); });

const sound = createGameSound(root, { onClose: () => { view.soundOpen = false; redraw(); }, extra: [padRow.element, pickupRow.element] });

function redraw() {
  screen.draw(state, view);
  const menus = [view.inventoryOpen, view.alliesOpen, view.mapOpen, view.sheet !== null, view.compare !== null, view.equipPick !== null].map(Number).join("");
  sound.update(state, view.started && state.status === "playing", menus, view.soundOpen);
  padRow.update(view.showPad);
  pickupRow.update(settings.autoPickup);
}

/**
 * action を reduce に渡し、変わったら描き直す。冒険が終わったらハイスコアに記録する。
 * @param {Action} action
 */
function dispatch(action) {
  if (!view.started) return;
  if (action.type === "move") action = { ...action, pickup: settings.autoPickup }; // 自動で拾うか（GD 26.1）
  const facing = facingAfter(view.facing, action, state);
  const turned = facing !== view.facing;
  view.facing = facing;
  const next = reduce(state, action);
  if (next === state) { if (turned) redraw(); return; }
  const ended = state.status === "playing" && next.status !== "playing";
  sound.effects(state, next, action, view.fxSpeed);
  const dex = updateDex(view.dex, state, next);
  if (dex !== view.dex) { view.dex = dex; if (!debugBoss) dexStore.save(dex); }
  state = next;
  if (useSave) saves.save(state.status === "playing" ? state : null);
  if (ended) {
    if (!debugBoss) {
      const result = addHighScore(scores.load(), scoreEntry(state));
      scores.save(result.list);
      view.highScores = result.list;
      view.lastRank = result.rank;
    }
    view.inventoryOpen = view.alliesOpen = false;
    view.sheet = view.compare = null;
    view.equipPick = view.aiming = view.skillAim = view.foot = null;
    view.mapOpen = false;
    closeMenus();
    clicks.stop();
  }
  redraw();
}

/**
 * キー・パッド・ボタンの列・スワイプ・クリックのメニューの入力。どれも自動移動を止める。
 * @param {KeyAction} input
 */
function handleInput(input) {
  clicks.stop();
  const key = JSON.stringify(input);
  const now = performance.now();
  view.fxSpeed = key === lastInput.key && now - lastInput.at < FX.fastForward.repeatWindowMs ? FX.fastForward.speed : 1;
  lastInput = { key, at: now };
  if (input.type === "confirm" && !view.dexOpen && (!view.started || state.status !== "playing")) {
    if (view.started) { state = newGame(randomSeed()); view.facing = HERO_START_FACING; view.started = false; } // 終了画面 → タイトル
    else { view.started = true; view.lastRank = -1; view.resumable = false; } // タイトル → 冒険（続きからも同じ）
    redraw();
    return;
  }
  if (view.soundOpen) { // 音の設定画面: 閉じる操作だけ（ボタンは画面の中）
    if (input.type === "sound" || input.type === "close") { view.soundOpen = false; redraw(); }
    return;
  }
  if (view.helpOpen) { // 操作の説明: 閉じる操作だけ
    if (input.type === "help" || input.type === "close") { view.helpOpen = false; redraw(); }
    return;
  }
  if (view.dexOpen) { // 図鑑: 閉じる操作だけ（ボタンは画面の中）
    if (input.type === "dex" || input.type === "close") { view.dexOpen = false; redraw(); }
    return;
  }
  if (input.type === "dex") { closeMenus(); view.dexOpen = true; redraw(); return; }
  if (input.type === "sound" || input.type === "help") { closeMenus(); view[input.type === "sound" ? "soundOpen" : "helpOpen"] = true; redraw(); return; }
  if (!view.started) return;
  if (view.mapOpen) { // 全体マップの表示中: 閉じる操作だけ（ターンは進まない）
    if (input.type === "map" || input.type === "close") { view.mapOpen = false; redraw(); }
    return;
  }
  if (view.aiming !== null) { // 投げる向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）
    const index = view.aiming;
    if (input.type === "move") { view.aiming = null; dispatch({ type: "use", index, dir: input.dir }); redraw(); }
    else if (input.type === "close") { view.aiming = null; redraw(); }
    return;
  }
  if (view.foot) { commands.footInput(input); return; } // 足元の画面（GD 26.2）
  if (view.skillAim !== null) { // スキルの向きの選択中: 移動の入力が向き、閉じるでやめる（ターンを使わない）
    const slot = view.skillAim;
    if (input.type === "move") { view.skillAim = null; dispatch({ type: "skill", slot, dir: input.dir }); redraw(); }
    else if (input.type === "close") { view.skillAim = null; redraw(); }
    return;
  }
  if (state.skillOffer) { // スキルを忘れる選択: 番号キーで忘れる、Esc で覚えない
    if (input.type === "slot") dispatch({ type: "learn", forget: input.index });
    else if (input.type === "close") dispatch({ type: "learn", forget: null });
    return;
  }
  if (commands.overlayOpen()) { // 重ねた画面の操作だけ受け付ける
    if (input.type === "close" || (input.type === "status" && view.sheet?.target === "player")) commands.handleUi({ type: "back" });
    else if (input.type === "confirm" && view.compare?.pick != null) commands.handleUi({ type: "replace" });
    else if (input.type === "confirm" && view.sheet?.confirming) commands.handleUi({ type: "farewell" });
    return;
  }
  switch (input.type) {
    case "status":
      commands.handleUi({ type: "openSheet", target: "player" });
      return;
    case "map":
      closeMenus();
      view.mapOpen = true;
      redraw();
      return;
    case "inventory":
      view.inventoryOpen = !view.inventoryOpen;
      redraw();
      return;
    case "allies":
      view.alliesOpen = !view.alliesOpen;
      redraw();
      return;
    case "slot":
      if (view.inventoryOpen) commands.chooseItem(input.index);
      else if (view.alliesOpen && state.allies[input.index]) commands.cycleTactic(state.allies[input.index].id); // P のあと番号キー: その仲間の作戦
      return;
    case "tactic":
      commands.cycleTactic(input.id);
      return;
    case "foot":
      closeMenus();
      commands.openFoot();
      return;
    case "skill":
      closeMenus();
      commands.chooseSkill(input.slot);
      return;
    case "close":
      if (state.offer) { dispatch({ type: "recruit", accept: false }); return; }
      if (state.stairsPrompt) { dispatch({ type: "stay" }); return; }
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

createKeyboard(KEY_BINDINGS).subscribe(handleInput);
document.addEventListener("click", closeMenus);
redraw();
root.dataset.ready = "true";
