// レベルアップの選択と、大技の選択（GD 249.5）の入力（GD 35.1・47 章）: 選択肢を選ぶ、能力ポイントを振る欄を開く・閉じる。出た直後は選ばない。描画は ui/level-choice.js。
import { addAllot, canAllot, canApply, pointsLeft } from "../core/allot.js";
import { currentChoice } from "../core/choices.js";
import { STAT_KEYS } from "../data/rules.js";
import { createOpenGuard } from "./open-guard.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/**
 * 選ぶ画面に、能力ポイントのボタンを出すか（最初の技と授けの石の選択では出さない）。
 * @param {GameState} state
 * @returns {boolean}
 */
export function offersPoints(state) {
  return !state.artChoice && (state.levelChoice?.level ?? 0) > 1 && pointsLeft(state.player) > 0;
}

/**
 * 係を作る。
 * @param {object} ctx
 * @param {() => GameState} ctx.state
 * @param {import("../ui/render-types.js").ViewState} ctx.view levelAllot を書き換える
 * @param {(action: import("../core/reduce.js").Action) => void} ctx.dispatch
 * @param {(cmd: import("../ui/overlay.js").UiCommand) => void} ctx.handleUi 画面の操作（振る欄のボタンと同じ道を通す）
 * @param {import("../ui/selection-sound.js").Select} ctx.select
 * @param {() => boolean} [ctx.holding] 戦いの演出のために、窓を待たせているか（GD 256 章）
 * @param {ReturnType<typeof createOpenGuard>} [ctx.guard]
 * @returns {{ update: () => void, choose: (index: number) => void, input: (input: import("../data/keys.js").KeyAction) => void }} update は描く前に呼ぶ（新しい選択が見えたら、待ち時間を数え始める）
 */
export function createLevelPick({ state, view, dispatch, handleUi, select, holding = () => false, guard = createOpenGuard() }) {
  let shown = "";
  const choose = (/** @type {number} */ index) => {
    if (view.levelAllot || holding() || !guard.ready()) return;
    dispatch({ type: currentChoice(state()) === "art" ? "artPick" : "choose", index });
  };
  return {
    choose,
    update() {
      const s = state();
      const front = currentChoice(s);
      const choosing = view.started && s.status === "playing" && (front === "choose" || front === "art");
      if (view.levelAllot && !(choosing && offersPoints(s))) view.levelAllot = null;
      const key = choosing && !holding() && view.help === null && !view.soundOpen && !view.dexOpen && !view.titleMenu ? JSON.stringify(front === "art" ? s.artChoice : s.levelChoice) : "";
      if (key && key !== shown) guard.open();
      shown = key;
    },
    input(input) {
      const plan = view.levelAllot;
      const { player } = state();
      if (!plan) {
        if (input.type === "slot") choose(input.index);
        else if (input.type === "status" && offersPoints(state())) handleUi({ type: "allotOpen" });
        return;
      }
      if (input.type === "close" || input.type === "status") handleUi({ type: "allotClose" });
      else if (input.type === "confirm" && canApply(player, plan)) handleUi({ type: "allotApply" });
      else if (input.type === "slot" && canAllot({ ...player, allot: addAllot(player.allot, plan) }, STAT_KEYS[input.index])) handleUi({ type: "allotPlan", plan: addAllot(plan, { [STAT_KEYS[input.index]]: 1 }) });
      else if (input.type === "slot" || input.type === "confirm") select("blocked");
    },
  };
}
