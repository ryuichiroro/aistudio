import assert from "node:assert/strict";
import { test } from "node:test";
import { CLASSES } from "../src/data/classes.js";
import { reduce } from "../src/core/reduce.js";
import { answerOffer } from "../src/core/allies.js";
import { createCommands } from "../src/input/commands.js";
import { footOptions } from "../src/input/foot.js";
import { actionSelection, bindSelectionSounds, createSelectionFeedback } from "../src/ui/selection-sound.js";
import { fromAscii } from "./helpers.js";

function recorder() {
  const played = [], pending = [];
  const feedback = createSelectionFeedback(sound => played.push(sound), flush => pending.push(flush));
  return {
    feedback,
    expect(...expected) {
      for (const flush of pending.splice(0)) flush();
      assert.deepEqual(played.splice(0), expected);
    },
  };
}

test("タップ・ボタン・フォーカス移動で、音の種類を1回だけ再生側に渡す", (t) => {
  const { feedback, expect } = recorder();
  function eventHub() {
    const listeners = new Map();
    return {
      addEventListener(type, listener) {
        const list = listeners.get(type) ?? [];
        listeners.set(type, [...list, listener]);
      },
      fire(type, target, key) {
        const e = { target, key, defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; } };
        for (const listener of listeners.get(type) ?? []) listener(e);
        return e;
      },
    };
  }
  const doc = eventHub();
  const root = { ...eventHub(), ownerDocument: doc, contains: () => true };
  class Control {
    constructor(kind, { role = false, disabled = false } = {}) {
      this.dataset = { choiceSound: kind };
      this.role = role;
      this.disabled = disabled;
    }
    closest() { return this; }
    matches(selector) {
      if (selector.startsWith(":")) return this.disabled;
      return this.role ? selector.includes("[role=button]") : selector.includes("button");
    }
    click() { doc.fire("click", this); }
  }
  Object.defineProperties(globalThis, { Element: { configurable: true, value: Control }, HTMLElement: { configurable: true, value: Control } });
  t.after(() => { delete globalThis.Element; delete globalThis.HTMLElement; });
  bindSelectionSounds(root, feedback);

  for (const [screen, kind, expected] of [
    ["タイトル開始", undefined, "confirm"], ["名前と外見", "cursor", "cursor"], ["名前を確定", undefined, "confirm"],
    ["タンク選択", undefined, "confirm"], ["成長スキル", undefined, "confirm"], ["仲間を選ぶ", undefined, "confirm"],
    ["アイテム選択", undefined, "confirm"], ["確認を取り消す", "cancel", "cancel"], ["地図を閉じる", "cancel", "cancel"],
    ["図鑑の絞り込み", "cursor", "cursor"], ["設定の音量", "cursor", "cursor"], ["ストックに持ち帰る1体", undefined, "confirm"],
    ["リザルトから戻る", "cancel", "cancel"], ["タッチパッドの通常移動", "none", undefined],
  ]) {
    const button = new Control(kind);
    doc.fire("pointerdown", button);
    doc.fire("pointerup", button);
    doc.fire("click", button);
    expect(...(expected ? [expected] : []));
    doc.fire("keydown", button, "Enter");
    assert.equal(root.fire("keydown", button, "Enter").stopped, true, screen);
    expect(...(expected ? [expected] : []));
  }
  const card = new Control(undefined, { role: true });
  doc.fire("keydown", card, "Enter");
  assert.equal(root.fire("keydown", card, "Enter").defaultPrevented, true);
  expect("confirm");

  const unavailable = new Control(undefined, { disabled: true });
  doc.fire("click", unavailable);
  expect("blocked");
  doc.fire("click", unavailable).preventDefault(); // 長押しで説明を出したクリックをツールチップが無効にする。
  doc.fire("click", card).preventDefault();
  expect();
  doc.fire("keydown", card, "Tab");
  doc.fire("focusin", unavailable);
  expect("cursor");
  doc.fire("pointerdown", card);
  doc.fire("focusin", card);
  expect();

  const skill = new Control();
  doc.fire("click", skill);
  feedback.request("cursor"); // 1回目のタップで範囲が表示された。
  doc.fire("click", skill);
  feedback.request("confirm");
  feedback.suggest("cancel"); // 実行の結果としてメニューも閉じた。
  expect("cursor", "confirm");
});

test("足元・スキル・対象選び・クラスのキー操作は入れ子の決定を1音にまとめる", () => {
  const { feedback, expect } = recorder();
  let state = fromAscii(["#######", "#@....#", "#######"]);
  state.items.push({ kind: "herb", x: state.player.x, y: state.player.y });
  const view = { started: true, foot: null, sheet: null, compare: null, equipPick: null, givePick: null, fuse: null };
  const commands = createCommands({ view, state: () => state, redraw() {}, closeMenus() {}, select: feedback.request,
    dispatch(action) {
      const next = reduce(state, action);
      const sound = actionSelection(state, next, action);
      if (sound) feedback.request(sound);
      state = next;
    },
  });
  const run = (operate, sound) => { feedback.begin(); operate(); expect(sound); };
  run(() => commands.openFoot(), "confirm");
  run(() => commands.footInput({ type: "move", dir: "s" }), "cursor");
  run(() => commands.footInput({ type: "slot", index: 99 }), "blocked");
  run(() => commands.footInput({ type: "close" }), "cancel");
  run(() => commands.openFoot(), "confirm");
  const use = footOptions(state, view.foot).findIndex(o => o.use);
  assert.ok(use >= 0);
  run(() => commands.chooseFoot(use), "confirm");
  run(() => commands.chooseItem(99), "blocked");
  state.player.skills = [{ id: "needle", cd: 2 }];
  run(() => commands.chooseSkill(0), "blocked");
  state.offer = { species: "mokori", level: 1, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, skills: [], x: 3, y: 1 };
  answerOffer(state, true);
  const tank = CLASSES.findIndex(c => c.id === "tank");
  run(() => commands.learnInput({ type: "close" }), "blocked");
  run(() => commands.learnInput({ type: "slot", index: tank }), "classPick");
  assert.equal(state.allies[0].role, "tank");
  run(() => commands.handleUi({ type: "openSheet", target: state.allies[0].id }), "confirm");
  run(() => commands.handleUi({ type: "back" }), "cancel");
});
