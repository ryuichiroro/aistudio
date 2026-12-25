import { wearerOf } from "../core/equipment.js";
import { footInBag, FOOT_INDEX } from "../core/footing.js";
import { useBlocked } from "../core/revive.js";
import { ACTION_SOUNDS, CHOICE_SOUNDS } from "../data/choice-sound.js";
import { joinSoundOf } from "./join-sound.js";

/** @typedef {import("../data/choice-sound.js").ChoiceSound | import("../data/join-sound.js").JoinSound} SelectionSound */
/** @typedef {(sound: SelectionSound) => void} Select */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {{ sound?: SelectionSound, click?: Event, decided?: boolean, done?: boolean }} Gesture decided は操作の結果で決まった、done は鳴らした */

/** 選択結果を、判定後の状態から音に変換する（対応は data/choice-sound.js）。歩行や足踏みは場面の音に任せる。
 * @param {GameState} prev @param {GameState} next @param {Action} action @returns {SelectionSound | undefined} */
export function actionSelection(prev, next, action) {
  const sound = ACTION_SOUNDS[action.type];
  if (!sound) return undefined;
  if (refused(prev, next, action)) return "blocked";
  switch (action.type) {
    case "recruit": {
      if (!action.accept) return "cancel";
      const ally = joinedAlly(prev, next);
      return ally ? joinSoundOf(ally) : "blocked"; // 置き場所がなければ加わらない
    }
    case "learn": return action.forget === null ? "cancel" : sound;
    case "allyPick": return action.index === null ? "cancel" : prev.allyPick?.kind === "class" ? "classPick" : sound;
    case "choose": return prev.levelChoice?.options[action.index]?.kind === "passive" ? "passive" : next.skillOffer ? "confirm" : sound; // 枠が埋まっていれば、忘れる技を選んでから
    case "use": case "rest": return next.allies.length > prev.allies.length ? "join" : sound; // よみがえった
  }
  return sound;
}

/** この返事で仲間になった個体（隊に加わったか、持ち帰る候補になった大ボス）。ならなければ undefined @param {GameState} prev @param {GameState} next */
function joinedAlly(prev, next) {
  if (next.bossMate && !prev.bossMate) return next.bossMate;
  const joined = next.events.find((e) => e.kind === "recruit");
  return joined?.kind === "recruit" ? next.allies.find((a) => a.id === joined.id) : undefined;
}

/** 選べなかったか @param {GameState} prev @param {GameState} next @param {Action} action */
function refused(prev, next, action) {
  if (next === prev) return true;
  switch (action.type) {
    case "skill": case "art": return next.turn === prev.turn;
    case "descend": return next.floor === prev.floor;
    case "unequip": return Boolean(wearerOf(next, action.target)?.equipment[action.slot]);
    case "use": {
      const held = action.index === FOOT_INDEX ? footInBag(prev) : { state: prev, index: action.index };
      return !held || useBlocked(held.state, held.index) !== null;
    }
  }
  return false;
}

/** 1つの入力で1音だけ鳴らす。操作の結果がボタンの既定音に優先する。
 * @param {Select} play @param {(flush: () => void) => void} [defer] */
export function createSelectionFeedback(play, defer = flush => setTimeout(flush, 0)) {
  /** @type {Gesture | null} */
  let active = null;
  /** @param {Gesture} gesture */
  const emit = (gesture) => {
    if (gesture.done || !gesture.sound || gesture.click?.defaultPrevented) return;
    gesture.done = true;
    play(gesture.sound);
  };
  return {
    begin() {
      /** @type {Gesture} */
      const gesture = {};
      active = gesture;
      // ネイティブのクリックで途中にマイクロタスクが走っても、対象のハンドラーまで待つ。
      defer(() => {
        if (active === gesture) active = null;
        emit(gesture);
      });
    },
    /** @param {SelectionSound} sound */
    request(sound) {
      if (active) { active.sound = sound; active.click = undefined; active.decided = true; }
      else play(sound);
    },
    /** @param {SelectionSound} sound @param {Event} [click] 長押しで無効になったクリックは鳴らさない */
    suggest(sound, click) {
      if (active && !active.sound) { active.sound = sound; active.click = click; }
    },
    /** 画面を描き直す前に呼ぶ: 決まった音があれば、描き終わるのを待たずに鳴らす。同じ入力では、もう鳴らさない */
    flush() { if (active?.decided) emit(active); },
  };
}

const controls = "button, summary, [role=button], [data-choice-sound]";

/** ハンドラーが伝播を止めるメニューでも、タップとネイティブのキー操作を同じ経路で受け取る。
 * @param {HTMLElement} root @param {ReturnType<typeof createSelectionFeedback>} feedback */
export function bindSelectionSounds(root, feedback) {
  const doc = root.ownerDocument;
  let tab = false;
  /** @param {EventTarget | null} target */
  const controlAt = (target) => {
    const element = target instanceof Element ? target.closest(controls) : null;
    return element instanceof HTMLElement && root.contains(element) ? element : null;
  };
  doc.addEventListener("keydown", (e) => { feedback.begin(); tab = e.key === "Tab"; }, true);
  for (const type of ["pointerdown", "pointerup", "click"]) doc.addEventListener(type, () => { feedback.begin(); tab = false; }, true);
  doc.addEventListener("focusin", (e) => {
    const control = controlAt(e.target);
    if (tab && control && control.dataset.choiceSound !== "none") feedback.suggest("cursor");
    tab = false;
  }, true);
  doc.addEventListener("click", (e) => {
    const control = controlAt(e.target);
    if (!control) return;
    const kind = control.dataset.choiceSound;
    if (control.matches(":disabled, [aria-disabled=true]") || kind === "blocked") {
      feedback.suggest("blocked", e);
    } else if (kind !== "none") {
      feedback.suggest(kind && Object.hasOwn(CHOICE_SOUNDS, kind) ? /** @type {SelectionSound} */ (kind) : "confirm", e);
    }
  }, true);
  root.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey || (e.key !== "Enter" && e.key !== " ")) return;
    const control = controlAt(e.target);
    if (control !== e.target || !control?.matches("button, summary, [role=button]")) return;
    // ボタンにフォーカスがあるときは、盤面用の Enter と足踏みに変換しない。
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) control.click();
  }, true);
}
