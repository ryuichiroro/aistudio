// タイトル画面とクリア / ゲームオーバー画面（盤面の上に重ねる）。ハイスコアは終了画面に出し、タイトルからは「記録」で見る。描画のみ。
import { Z } from "../data/design.js";
import { THEME, TEXT } from "../data/view.js";
import { createButton } from "./button.js";
import { setKeyText } from "./key-text.js";
import { scoreOf } from "../core/progress.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { runAchievementCards } from "./achievements.js";
import { nextChoice } from "./dungeon-pick.js";
import { clearSummary, scoreRows } from "./records.js";
import { createTitleAsks } from "./title-asks.js";
import { createTitleScreen } from "./title-screen.js";
import { titleWindowPane } from "./title-window.js";
import { TITLE_TEXT } from "../data/strings.ja.js";

/** 実績まとめの幅 */
const SUMMARY_WIDTH = "min(94%, 560px)";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */
/** @typedef {ReturnType<ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>["view"]>} ExpeditionView */
/** @typedef {{ started: boolean, highScores: readonly ScoreEntry[], lastRank: number, runTime: number | null, resumable: boolean, retry: boolean, achievementSummary?: readonly import("./achievements.js").RunAchievementRow[] | null, achievementSummaryOpen?: boolean }} ScreenView lastRank は直前の冒険の順位（0 始まり、入らなければ −1）。runTime は直前の冒険の時間（秒）。resumable はタイトルの state が保存した続きか、retry は倒れて、やり直すかを選ぶところか（GD 96 章）。achievementSummary は今回獲得した実績の表示内容。 */

/**
 * タイトルと冒険終了の重ねる画面を作る。終了画面は保存地点へのやり直しを選ぶ間を除き、背景を押しても先に進む。
 * @param {import("./title-screen.js").TitleHandlers & import("./title-asks.js").AskHandlers & { titles: () => import("./achievements.js").Titles, onWear: (id: string | null) => void, onConfirm: () => void, onRetry: () => void, onGiveUp: () => void }} handlers
 */
export function createScreens(handlers) {
  const element = document.createElement("div");
  const titleScreen = createTitleScreen(handlers);
  const asks = createTitleAsks(handlers);
  Object.assign(element.style, {
    position: "absolute", inset: "0", background: THEME.overlay, display: "none", zIndex: Z.screen, cursor: "pointer",
    flexDirection: "column", alignItems: "center", justifyContent: "safe center", overflowY: "auto", gap: "0.4em", textAlign: "center", padding: "0 0.5em",
  });
  const title = document.createElement("div");
  title.style.fontSize = "1.8em";
  const body = document.createElement("div");
  body.style.whiteSpace = "pre-wrap";
  const record = document.createElement("div");
  record.style.color = THEME.accent;
  const scores = document.createElement("div");
  Object.assign(scores.style, { whiteSpace: "pre-wrap", marginTop: "0.6em", textAlign: "left" });
  const hint = document.createElement("div");
  hint.style.color = THEME.muted;
  hint.style.marginTop = "0.8em";
  /** @param {string} label @param {() => void} action @param {import("./button.js").ButtonKind} [kind] */
  const button = (label, action, kind = "normal") => {
    const b = createButton(label, (e) => { e.stopPropagation(); action(); }, { kind });
    b.style.marginTop = "0.4em";
    return b;
  };
  const register = button(EXPEDITION_TEXT.register, () => handlers.onExpedition("register"), "decide");
  const progressStatus = document.createElement("div");
  progressStatus.style.color = THEME.accent;
  progressStatus.setAttribute("role", "status");
  const retryButton = button("", handlers.onRetry, "decide");
  const giveUpButton = button(TEXT.giveUp, handlers.onGiveUp, "danger");
  giveUpButton.dataset.choiceSound = "cancel";
  const summaryClose = button("", handlers.onConfirm);
  setKeyText(summaryClose, ACHIEVEMENT_TEXT.runClose);
  const summary = document.createElement("section");
  Object.assign(summary.style, { width: SUMMARY_WIDTH, flexShrink: "0", padding: "0.6em 0", overflowWrap: "anywhere" });
  const summaryTitle = document.createElement("h2");
  Object.assign(summaryTitle.style, { color: THEME.accent, margin: "0 0 0.4em", fontSize: "1.4em" });
  summaryTitle.textContent = ACHIEVEMENT_TEXT.runTitle;
  const summaryList = document.createElement("div");
  summaryList.style.textAlign = "left";
  summary.append(summaryTitle, summaryList, summaryClose);
  const content = [title, body, record, register, progressStatus, scores, hint, retryButton, giveUpButton];
  element.append(...content);
  for (const el of content) el.style.flexShrink = "0";
  element.addEventListener("click", (e) => { e.stopPropagation(); if (!asking) handlers.onConfirm(); });

  /** 今出している実績のまとめと、そのとき名乗っていた称号。変わったら作り直す @type {{ rows: unknown, worn: string | undefined }} */
  let drawn = { rows: null, worn: undefined };
  let asking = false; // やり直すかを選ぶ間は、ボタンのほかを押しても進めない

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
      const buttons = [...summary.querySelectorAll("button")];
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
      element.style.display = !shown ? "none" : view.started ? "flex" : "block";
      element.dataset.screen = !shown ? "" : view.started ? state.status : "title";
      asking = shown && view.retry;
      const ask = view.titleMenu ?? null;
      const front = titleWindowPane({ ...view, started: false }, progress.panel !== null) === ask; // 冒険中も、上に重なる順は同じ
      asks.update(ask, front, TITLE_TEXT.saveDetails({ ...state, level: state.player.level }), view.started, view.started && view.pause === null ? "close" : "back");
      element.dataset.choiceSound = !view.started || asking ? "none" : "confirm";
      if (!view.started) {
        if (titleScreen.element.parentNode !== element) element.replaceChildren(titleScreen.element);
        titleScreen.show(state, view);
        return;
      }
      titleScreen.hide();
      if (!shown) return;
      if (view.achievementSummaryOpen && view.achievementSummary) {
        element.dataset.screen = "run-achievements";
        const { worn } = handlers.titles();
        const opened = summary.parentNode !== element;
        if (opened || drawn.rows !== view.achievementSummary || drawn.worn !== worn?.id) {
          const focused = summaryList.contains(document.activeElement);
          drawn = { rows: view.achievementSummary, worn: worn?.id };
          summaryList.replaceChildren(...runAchievementCards(view.achievementSummary, worn, handlers.onWear));
          if (focused) summaryClose.focus({ preventScroll: true }); // 押した「名乗る」は「名乗り中」に変わって消える
        }
        if (opened) {
          element.replaceChildren(summary);
          element.scrollTop = 0;
        }
        return;
      }
      if (title.parentNode !== element) {
        element.replaceChildren(...content);
        element.scrollTop = 0;
      }
      const clear = state.status === "cleared" ? progress.current : null;
      register.style.display = clear && progress.canRegister ? "inline-block" : "none";
      progressStatus.textContent = clear ? progress.clearNotice : "";
      progressStatus.style.display = progressStatus.textContent ? "block" : "none";
      const cleared = state.status === "cleared";
      title.textContent = cleared ? TEXT.clearTitle : TEXT.gameOverTitle;
      title.style.color = cleared ? THEME.accent : THEME.danger;
      const result = TEXT.endStats({ ...state, level: state.player.level, score: scoreOf(state), time: view.runTime });
      body.textContent = [...result, ...(clear ? clearSummary(clear) : [])].join("\n");
      record.textContent = view.lastRank >= 0 ? TEXT.newRecord(view.lastRank) : "";
      setKeyText(hint, view.retry ? TEXT.retryHint : view.achievementSummary ? ACHIEVEMENT_TEXT.runNext : TEXT.endHint);
      if (state.checkpoint) retryButton.textContent = TEXT.retry({ ...state.checkpoint, level: state.checkpoint.player.level });
      retryButton.style.display = giveUpButton.style.display = view.retry ? "inline-block" : "none";
      scores.style.display = view.retry ? "none" : "block"; // やり直すかを選ぶ間は、まだ記録していない
      scores.textContent = [TEXT.highScoresTitle, ...scoreRows(view.highScores)].join("\n");
    },
  };
}
