import { wearerOf } from "../core/equipment.js";
import { footInBag, FOOT_INDEX } from "../core/footing.js";
import { useBlocked } from "../core/revive.js";

/** @typedef {import("../data/sound.js").SelectionSound} SelectionSound */
/** @typedef {(sound: SelectionSound) => void} Select */
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {{ sound?: SelectionSound, click?: Event }} Gesture */

/** 選択結果を、判定後の状態から音に変換する。歩行や足踏みは場面の音に任せる。
 * @param {GameState} prev @param {GameState} next @param {Action} action @returns {SelectionSound | undefined} */
export function actionSelection(prev, next, action) {
  switch (action.type) {
    case "stay": return next === prev ? "blocked" : "cancel";
    case "recruit": return next === prev ? "blocked" : action.accept ? "confirm" : "cancel";
    case "learn": return next === prev ? "blocked" : action.forget === null ? "cancel" : "confirm";
    case "allyPick": return next === prev ? "blocked" : action.index === null ? "cancel" : prev.allyPick?.kind === "class" ? "classPick" : "confirm";
    case "tactic": case "skillToggle": return next === prev ? "blocked" : "cursor";
    case "skill": case "art": return next.turn === prev.turn ? "blocked" : "confirm";
    case "descend": return next.floor === prev.floor ? "blocked" : "confirm";
    case "unequip": return wearerOf(next, action.target)?.equipment[action.slot] || next === prev ? "blocked" : "confirm";
    case "use": {
      const held = action.index === FOOT_INDEX ? footInBag(prev) : { state: prev, index: action.index };
      return next === prev || !held || useBlocked(held.state, held.index) ? "blocked" : "confirm";
    }
    case "allot": case "artPick": case "choose": case "drop": case "eat": case "equip": case "farewell": case "handOver":
    case "fuse": case "pickup": case "rest": case "swap": case "warp": case "mapWarp": case "wear":
      return next === prev ? "blocked" : "confirm";
  }
}

/** 1つの入力を終えてから1音を要求する。操作の結果がボタンの既定音に優先する。
 * @param {Select} play @param {(flush: () => void) => void} [defer] */
export function createSelectionFeedback(play, defer = flush => setTimeout(flush, 0)) {
  /** @type {Gesture | null} */
  let active = null;
  return {
    begin() {
      /** @type {Gesture} */
      const gesture = {};
      active = gesture;
      // ネイティブのクリックで途中にマイクロタスクが走っても、対象のハンドラーまで待つ。
      defer(() => {
        if (active === gesture) active = null;
        if (gesture.sound && !gesture.click?.defaultPrevented) play(gesture.sound);
      });
    },
    /** @param {SelectionSound} sound */
    request(sound) {
      if (active) { active.sound = sound; active.click = undefined; }
      else play(sound);
    },
    /** @param {SelectionSound} sound @param {Event} [click] 長押しで無効になったクリックは鳴らさない */
    suggest(sound, click) {
      if (active && !active.sound) { active.sound = sound; active.click = click; }
    },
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
      feedback.suggest(kind === "cursor" || kind === "cancel" ? kind : "confirm", e);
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
