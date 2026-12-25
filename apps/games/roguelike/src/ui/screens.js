// タイトル画面と、冒険の終わりの窓（ui/end-screen.js）を載せる幕。盤面の上に重ねる。描画のみ。
import { Z } from "../data/design.js";
import { THEME } from "../data/view.js";
import { TITLE_TEXT } from "../data/strings.ja.js";
import { nextChoice } from "./dungeon-pick.js";
import { createEndWindow, createRunAchievements } from "./end-screen.js";
import { createTitleAsks } from "./title-asks.js";
import { createTitleScreen } from "./title-screen.js";
import { titleWindowPane } from "./title-window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */
/** @typedef {ReturnType<ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>["view"]>} ExpeditionView */
/** @typedef {{ started: boolean, highScores: readonly ScoreEntry[], lastRank: number, runTime: number | null, resumable: boolean, retry: boolean, achievementSummary?: readonly import("./achievements.js").RunAchievementRow[] | null, achievementSummaryOpen?: boolean }} ScreenView lastRank は直前の冒険の順位（0 始まり、入らなければ −1）。runTime は直前の冒険の時間（秒）。resumable はタイトルの state が保存した続きか、retry は倒れて、やり直すかを選ぶところか（GD 96 章）。achievementSummary は今回獲得した実績の表示内容。 */

/**
 * タイトルと冒険終了の重ねる画面を作る。終了画面は保存地点へのやり直しを選ぶ間を除き、窓の外や余白を押しても先に進む。
 * @param {import("./title-screen.js").TitleHandlers & import("./title-asks.js").AskHandlers & { titles: () => import("./achievements.js").Titles, onWear: (id: string | null) => void, onConfirm: () => void, onRetry: () => void, onGiveUp: () => void }} handlers
 */
export function createScreens(handlers) {
  const element = document.createElement("div");
  const titleScreen = createTitleScreen(handlers);
  const asks = createTitleAsks(handlers);
  const ending = createEndWindow(handlers), summary = createRunAchievements(handlers);
  element.className = "win-backdrop";
  Object.assign(element.style, { background: THEME.overlay, display: "none", zIndex: Z.screen, overflowY: "auto" });
  element.append(ending.element, summary.element);
  element.addEventListener("click", (e) => { e.stopPropagation(); if (!ending.asking()) handlers.onConfirm(); });

  return {
    element,
    /** タイトルに重ねる窓（置き場所は ui/title-window.js） */
    askElements: asks.elements,
    settle: asks.settle,
    /** @param {import("../data/keys.js").KeyAction} input */
    titleInput: (input) => asks.input(input) || titleScreen.input(input),
    drawTitle: titleScreen.draw,
    /** 「今回獲得した実績」のボタン（名乗る・トップへ戻る）の間を、上下左右の入力で移る @param {import("@kit/grid").Dir} dir @returns {boolean} 移ったか */
    summaryMove(dir) {
      const buttons = summary.buttons();
      const next = nextChoice({ n: "ArrowUp", s: "ArrowDown", w: "ArrowLeft", e: "ArrowRight" }[/** @type {"n"} */ (dir)] ?? "", buttons.findIndex((b) => b === document.activeElement), buttons.length);
      if (next === null) return false;
      buttons[next].focus();
      return true;
    },
    /** @param {GameState} state @param {ScreenView & import("./title-screen.js").TitleView & Parameters<typeof titleWindowPane>[0] & { pause: number | null }} view
     * @param {boolean} hold 終了画面を出さずに最後の演出を見せる @param {ExpeditionView} progress */
    update(state, view, hold, progress) {
      const ended = state.status !== "playing";
      const shown = !view.started || (ended && !hold);
      const rows = view.started && shown && view.achievementSummaryOpen ? view.achievementSummary : null;
      element.style.display = !shown ? "none" : view.started ? "flex" : "block";
      element.dataset.screen = !shown ? "" : !view.started ? "title" : rows ? "run-achievements" : state.status;
      const ask = view.titleMenu ?? null;
      const front = titleWindowPane({ ...view, started: false }, progress.panel !== null) === ask; // 冒険中も、上に重なる順は同じ
      asks.update(ask, front, TITLE_TEXT.saveDetails({ ...state, level: state.player.level }), view.started, view.started && view.pause === null ? "close" : "back");
      element.dataset.choiceSound = !view.started || view.retry ? "none" : "confirm";
      element.style.cursor = view.retry ? "default" : "pointer";
      if (!view.started) {
        ending.hide();
        summary.hide();
        if (titleScreen.element.parentNode !== element) element.replaceChildren(titleScreen.element);
        titleScreen.show(state, view);
        return;
      }
      titleScreen.hide();
      if (!shown || rows) ending.hide();
      if (!rows) summary.hide();
      if (!shown) return;
      if (ending.element.parentNode !== element) element.replaceChildren(ending.element, summary.element);
      if (rows) summary.update(rows);
      else ending.update(state, view, progress);
    },
  };
}
