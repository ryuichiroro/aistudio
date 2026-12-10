// roguelike の起動。シードを決め、入力（キー・タッチ）を reduce に、状態を描画につなぐ。
// 画面だけの状態（タイトル、持ち物・仲間一覧の開閉、メニュー、ステータス画面・比較画面、ハイスコア）もここで持つ。
import { createKeyboard } from "@kit/input";
import { createStore } from "@kit/storage";
import { createGame, reduce } from "./core/reduce.js";
import { visibleMonsterAt } from "./core/command.js";
import { addHighScore, isHighScoreList, scoreEntry } from "./core/highscores.js";
import { isSavedGame } from "./core/save.js";
import { DEBUG_BOSS, FLOORS, HIGH_SCORES, RECRUIT, SAVE } from "./data/rules.js";
import { FX } from "./data/fx.js";
import { itemById } from "./data/items.js";
import { KEY_BINDINGS } from "./data/keys.js";
import { MENU_WIDTH } from "./data/view.js";
import { createRenderer } from "./ui/render.js";
import { createGameSound } from "./ui/sound.js";

/** @typedef {import("./core/reduce.js").Action} Action */
/** @typedef {import("./data/keys.js").KeyAction} KeyAction */
/** @typedef {import("./core/highscores.js").ScoreEntry} ScoreEntry */
/** @typedef {import("./ui/overlay.js").UiCommand} UiCommand */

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
/** ?debug=boss: ボス部屋の入口から始める開発用（ハイスコアに記録しない） */
const debugBoss = new URLSearchParams(location.search).get("debug") === "boss";

/**
 * 新しい冒険の state。
 * @param {number} seed
 */
function newGame(seed) {
  return debugBoss ? createGame(seed, { startFloor: FLOORS.last, startLevel: DEBUG_BOSS.level, nearBoss: true }) : createGame(seed);
}

/** 途中セーブ: 毎ターンの冒険の state（終わったら null）。?seed= と ?debug=boss のときは使わない */
const saves = createStore({ key: SAVE.key, version: SAVE.version, defaults: /** @type {import("./core/reduce.js").GameState | null} */ (null), validate: (v) => v === null || isSavedGame(v) });
const useSave = !debugBoss && !new URLSearchParams(location.search).has("seed");
const saved = useSave ? saves.load() : null;

const root = getRoot();
let state = saved ?? newGame(chooseSeed());
/** @type {import("./ui/render.js").ViewState} */
const view = {
  started: false, highScores: scores.load(), lastRank: -1, inventoryOpen: false, alliesOpen: false, sheet: null, compare: null, equipPick: null, fxSpeed: 1, aiming: null, mapOpen: false, soundOpen: false, resumable: saved !== null,
};
/** 押しっぱなしの判定: 直前の入力とその時刻 */
let lastInput = { key: "", at: -Infinity };

const screen = createRenderer(root, {
  onBoardClick(cell, left, top) {
    const m = view.started && state.status === "playing" && !overlayOpen() ? visibleMonsterAt(state, cell) : null;
    if (m) screen.menu.open(state, m, Math.min(left, root.clientWidth - MENU_WIDTH), top);
    else screen.menu.close();
  },
  onAttack(id) {
    screen.menu.close();
    dispatch({ type: "attack", id });
  },
  onUse: chooseItem,
  onUi: handleUi,
  onAnswer: answer,
  onDescend: () => dispatch({ type: "descend" }),
  onLearn: (forget) => dispatch({ type: "learn", forget }),
  onStay: () => dispatch({ type: "stay" }),
  onCancelAim: () => { view.aiming = null; redraw(); },
  onCloseMap: () => { view.mapOpen = false; redraw(); },
  onInput: handleInput,
  onConfirm: () => handleInput({ type: "confirm" }),
  onNewGame() { // 保存した続きを捨てて新しい冒険を始める
    saves.save(null);
    state = newGame(randomSeed());
    view.resumable = false;
    handleInput({ type: "confirm" });
  },
});

const sound = createGameSound(root, { onClose: () => { view.soundOpen = false; redraw(); } });

function redraw() {
  screen.draw(state, view);
  const menus = [view.inventoryOpen, view.alliesOpen, view.mapOpen, view.sheet !== null, view.compare !== null, view.equipPick !== null].map(Number).join("");
  sound.update(state, view.started && state.status === "playing", menus, view.soundOpen);
}

/**
 * action を reduce に渡し、変わったら描き直す。冒険が終わったらハイスコアに記録する。
 * @param {Action} action
 */
function dispatch(action) {
  if (!view.started) return;
  const next = reduce(state, action);
  if (next === state) return;
  const ended = state.status === "playing" && next.status !== "playing";
  sound.effects(state, next, action, view.fxSpeed);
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
    view.equipPick = view.aiming = null;
    view.mapOpen = false;
    screen.menu.close();
  }
  redraw();
}

/**
 * 仲間の申し出に答える。満員で加えるなら、まず入れ替えの比較画面を開く。
 * @param {boolean} accept
 */
function answer(accept) {
  if (accept && state.allies.length >= RECRUIT.maxAllies) { view.compare = { pick: null }; redraw(); return; }
  dispatch({ type: "recruit", accept });
}

/** @returns {boolean} ステータス画面・比較画面・装備の相手選びが開いているか（その間はターンを進めない） */
function overlayOpen() {
  return view.sheet !== null || view.compare !== null || view.equipPick !== null;
}

/**
 * 持ち物の index 番目を選んだ: 装備品なら相手選び、投げるものなら向きの選択、それ以外はすぐ使う。
 * @param {number} index
 */
function chooseItem(index) {
  const kind = state.inventory[index];
  if (!view.started || state.status !== "playing" || kind === undefined) return;
  const effect = itemById(kind).effect;
  if (effect === "equip") { view.equipPick = index; redraw(); return; }
  if (effect === "throw") { view.aiming = index; redraw(); return; }
  dispatch({ type: "use", index });
}

/**
 * ステータス画面・お別れの確認・入れ替えの比較と確認の操作。ターンを使うのは core の action（farewell / recruit）だけで、どちらもターンを使わない。
 * @param {UiCommand} cmd
 */
function handleUi(cmd) {
  if (!view.started || state.status !== "playing") return;
  screen.menu.close();
  switch (cmd.type) {
    case "openSheet":
      if (!view.compare) view.sheet = { target: cmd.target, confirming: false };
      break;
    case "equipTo": {
      const index = view.equipPick;
      view.equipPick = null;
      if (index !== null) dispatch({ type: "equip", index, target: cmd.target });
      break;
    }
    case "unequip":
      dispatch({ type: "unequip", target: cmd.target, slot: cmd.slot });
      break;
    case "toggleSkills":
      if (typeof view.sheet?.target === "number") dispatch({ type: "skillToggle", id: view.sheet.target });
      break;
    case "back":
      if (view.equipPick !== null) view.equipPick = null;
      else if (view.compare) view.compare = view.compare.pick !== null ? { pick: null } : null; // 確認 → 比較 → 申し出
      else if (view.sheet) view.sheet = view.sheet.confirming ? { ...view.sheet, confirming: false } : null;
      break;
    case "askFarewell":
      if (view.sheet && typeof view.sheet.target === "number") view.sheet = { ...view.sheet, confirming: true };
      break;
    case "farewell": {
      const id = view.sheet?.confirming ? view.sheet.target : null;
      view.sheet = null;
      if (typeof id === "number") dispatch({ type: "farewell", id });
      break;
    }
    case "pick":
      if (view.compare) view.compare = { pick: cmd.id };
      break;
    case "replace": {
      const id = view.compare?.pick ?? null;
      view.compare = null;
      if (id !== null) dispatch({ type: "recruit", accept: true, replace: id });
      break;
    }
  }
  redraw();
}

/**
 * キー・パッド・画面ボタン・スワイプの入力。
 * @param {KeyAction} input
 */
function handleInput(input) {
  const key = JSON.stringify(input);
  const now = performance.now();
  view.fxSpeed = key === lastInput.key && now - lastInput.at < FX.fastForward.repeatWindowMs ? FX.fastForward.speed : 1;
  lastInput = { key, at: now };
  if (input.type === "confirm" && (!view.started || state.status !== "playing")) {
    if (view.started) { state = newGame(randomSeed()); view.started = false; } // 終了画面 → タイトル
    else { view.started = true; view.lastRank = -1; view.resumable = false; } // タイトル → 冒険（続きからも同じ）
    redraw();
    return;
  }
  if (view.soundOpen) { // 音の設定画面: 閉じる操作だけ（ボタンは画面の中）
    if (input.type === "sound" || input.type === "close") { view.soundOpen = false; redraw(); }
    return;
  }
  if (input.type === "sound") { screen.menu.close(); view.soundOpen = true; redraw(); return; }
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
  if (state.skillOffer) { // スキルを忘れる選択: 1〜4 で忘れる、Esc で覚えない
    if (input.type === "slot") dispatch({ type: "learn", forget: input.index });
    else if (input.type === "close") dispatch({ type: "learn", forget: null });
    return;
  }
  if (overlayOpen()) { // 重ねた画面の操作だけ受け付ける
    if (input.type === "close" || (input.type === "status" && view.sheet?.target === "player")) handleUi({ type: "back" });
    else if (input.type === "confirm" && view.compare?.pick != null) handleUi({ type: "replace" });
    else if (input.type === "confirm" && view.sheet?.confirming) handleUi({ type: "farewell" });
    return;
  }
  switch (input.type) {
    case "status":
      handleUi({ type: "openSheet", target: "player" });
      return;
    case "map":
      screen.menu.close();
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
      if (view.inventoryOpen) chooseItem(input.index);
      return;
    case "close":
      if (state.offer) { dispatch({ type: "recruit", accept: false }); return; }
      if (state.stairsPrompt) { dispatch({ type: "stay" }); return; }
      screen.menu.close();
      view.inventoryOpen = view.alliesOpen = false;
      redraw();
      return;
    case "confirm":
      if (state.offer) answer(true);
      else dispatch({ type: "descend" });
      return;
    default:
      screen.menu.close();
      dispatch(input);
  }
}

createKeyboard(KEY_BINDINGS).subscribe(handleInput);
document.addEventListener("click", () => screen.menu.close());
redraw();
root.dataset.ready = "true";
