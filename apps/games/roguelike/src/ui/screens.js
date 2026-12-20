// タイトル画面とクリア / ゲームオーバー画面（盤面の上に重ねる）。ハイスコアは終了画面に出し、タイトルからは「記録」で見る。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { DEX_TEXT } from "../data/dex.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { createChangelog } from "./changelog.js";
import { setKeyText } from "./key-text.js";
import { scoreOf } from "../core/progress.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { runAchievementCards } from "./achievements.js";
import { clearSummary, scoreRows } from "./records.js";

/** タイトルのボタンの列の幅 */
const TITLE_WIDTH = "min(94%, 560px)";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */
/** @typedef {ReturnType<ReturnType<typeof import("../input/expeditions.js").createExpeditionFlow>["view"]>} ExpeditionView */
/** @typedef {{ started: boolean, highScores: readonly ScoreEntry[], lastRank: number, runTime: number | null, resumable: boolean, retry: boolean, achievementSummary?: readonly import("./achievements.js").RunAchievementRow[] | null, achievementSummaryOpen?: boolean }} ScreenView lastRank は直前の冒険の順位（0 始まり、入らなければ −1）。runTime は直前の冒険の時間（秒）。resumable はタイトルの state が保存した続きか、retry は倒れて、やり直すかを選ぶところか（GD 96 章）。achievementSummary は今回獲得した実績の表示内容。 */

/**
 * 重ねる画面を作る。どこをタップしても onConfirm（開始・続きから / タイトルへ）。続きがあるタイトルでは「はじめから」ボタンで onNewGame。タイトルの小さいボタンのうち「図鑑」ボタンで onOpenDex（GD 31 章）、「遊び方」ボタンで onOpenGuide（GD 49 章）。倒れてやり直せるときは「やり直す」で onRetry、「やり直さずに終わる」で onGiveUp（ほかの所を押しても何も起きない）。
 * @param {{ onConfirm: () => void, onNewGame: () => void, onOpenDex: () => void, onOpenGuide: () => void, onSettings: () => void, onRetry: () => void, onGiveUp: () => void, onExpedition: (kind: import("../input/expeditions.js").OpenPanel) => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, view: ScreenView, hold: boolean, progress: ExpeditionView) => void }} hold の間は終了画面を出さない（最後の演出を見せる）
 */
export function createScreens(handlers) {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "absolute", inset: "0", background: THEME.overlay, display: "none", zIndex: "2", cursor: "pointer",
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
  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.textContent = TEXT.newGame;
  Object.assign(fresh.style, {
    font: "inherit", color: THEME.text, background: "transparent", border: `1px solid ${THEME.border}`,
    borderRadius: `${THEME.radius}px`, minHeight: "44px", padding: "0 16px", marginTop: "0.4em", cursor: "pointer",
  });
  fresh.addEventListener("click", (e) => { e.stopPropagation(); handlers.onNewGame(); });
  const dexButton = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  dexButton.textContent = DEX_TEXT.open;
  dexButton.addEventListener("click", (e) => { e.stopPropagation(); handlers.onOpenDex(); });
  const guideButton = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  guideButton.textContent = GUIDE_TEXT.open;
  guideButton.addEventListener("click", (e) => { e.stopPropagation(); handlers.onOpenGuide(); });
  const settingsButton = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  settingsButton.textContent = TEXT.settingsTitle;
  settingsButton.addEventListener("click", (e) => { e.stopPropagation(); handlers.onSettings(); });
  const begin = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  begin.addEventListener("click", (e) => { e.stopPropagation(); handlers.onConfirm(); });
  /** @param {string} label @param {import("../input/expeditions.js").OpenPanel} kind */
  const expeditionButton = (label, kind) => {
    const b = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
    b.textContent = label;
    b.addEventListener("click", (e) => { e.stopPropagation(); handlers.onExpedition(kind); });
    return b;
  };
  const small = [dexButton, expeditionButton(EXPEDITION_TEXT.openStock, "stock"), expeditionButton(ACHIEVEMENT_TEXT.title, "achievements"),
    expeditionButton(EXPEDITION_TEXT.openRecords, "history"), guideButton, settingsButton];
  for (const b of small) Object.assign(b.style, { flex: "1 1 0", minWidth: "0", margin: "0", padding: "0 4px", fontSize: "0.9em", whiteSpace: "nowrap" });
  const actions = group([small.slice(0, 3), small.slice(3)].map((half) => { // 3 つずつ組にして、幅が足りなければ 3 つ＋3 つの 2 行に折り返す
    const row = group(half);
    Object.assign(row.style, { flex: "1 1 250px", flexWrap: "nowrap", width: "auto" });
    return row;
  }));
  const register = expeditionButton(EXPEDITION_TEXT.register, "register");
  const progressStatus = document.createElement("div");
  progressStatus.style.color = THEME.accent;
  progressStatus.setAttribute("role", "status");
  const retryButton = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  Object.assign(retryButton.style, { borderColor: THEME.accent, color: THEME.accent, whiteSpace: "normal" });
  retryButton.addEventListener("click", (e) => { e.stopPropagation(); handlers.onRetry(); });
  const giveUpButton = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  giveUpButton.textContent = TEXT.giveUp;
  giveUpButton.dataset.choiceSound = "cancel";
  giveUpButton.addEventListener("click", (e) => { e.stopPropagation(); handlers.onGiveUp(); });
  const summaryClose = /** @type {HTMLButtonElement} */ (fresh.cloneNode(true));
  setKeyText(summaryClose, ACHIEVEMENT_TEXT.runClose);
  summaryClose.addEventListener("click", (e) => { e.stopPropagation(); handlers.onConfirm(); });
  const summary = document.createElement("section");
  Object.assign(summary.style, { width: TITLE_WIDTH, flexShrink: "0", padding: "0.6em 0", overflowWrap: "anywhere" });
  const summaryTitle = document.createElement("h2");
  Object.assign(summaryTitle.style, { color: THEME.accent, margin: "0 0 0.4em", fontSize: "1.4em" });
  summaryTitle.textContent = ACHIEVEMENT_TEXT.runTitle;
  const summaryList = document.createElement("div");
  summaryList.style.textAlign = "left";
  summary.append(summaryTitle, summaryList, summaryClose);
  // 大きいボタン。ほかのボタンの元になる fresh は、写し終えてから大きくする
  for (const b of [begin, fresh]) Object.assign(b.style, { flex: "1 1 240px", maxWidth: "360px", minHeight: "56px", margin: "0", fontSize: "1.1em", fontWeight: "bold", whiteSpace: "normal" });
  Object.assign(begin.style, { background: THEME.accent, borderColor: THEME.accent, color: THEME.background });
  const starts = group([begin, fresh]);
  starts.style.marginTop = "0.6em";
  const log = createChangelog(); // タイトルにだけ出す（GD 89 章）
  log.dataset.choiceSound = "none";
  const content = [title, body, starts, actions, record, register, progressStatus, scores, hint, retryButton, giveUpButton, log];
  element.append(...content);
  for (const el of [title, body, record, scores, hint, retryButton, giveUpButton, starts, actions, register, progressStatus]) el.style.flexShrink = "0"; // 低い画面では調整ログから縮める
  element.addEventListener("click", (e) => { e.stopPropagation(); if (!asking) handlers.onConfirm(); });

  let asking = false; // やり直すかを選ぶ間は、ボタンのほかを押しても進めない

  return {
    element,
    update(state, view, hold, progress) {
      const ended = state.status !== "playing";
      const shown = !view.started || (ended && !hold);
      element.style.display = shown ? "flex" : "none";
      element.dataset.screen = !shown ? "" : ended ? state.status : "title";
      asking = shown && view.retry;
      element.dataset.choiceSound = asking ? "none" : "confirm";
      if (!shown) return;
      if (view.achievementSummaryOpen && view.achievementSummary) {
        element.dataset.screen = "run-achievements";
        if (summary.parentNode !== element) {
          summaryList.replaceChildren(...runAchievementCards(view.achievementSummary));
          element.replaceChildren(summary);
          element.scrollTop = 0;
        }
        return;
      }
      if (summary.parentNode === element) {
        element.replaceChildren(...content);
        element.scrollTop = 0;
      }
      const clear = state.status === "cleared" ? progress.current : null;
      register.style.display = clear && progress.canRegister ? "inline-block" : "none";
      progressStatus.textContent = clear ? progress.clearNotice : "";
      progressStatus.style.display = progressStatus.textContent ? "block" : "none";
      if (ended) {
        const cleared = state.status === "cleared";
        title.textContent = cleared ? TEXT.clearTitle : TEXT.gameOverTitle;
        title.style.color = cleared ? THEME.accent : THEME.danger;
        const result = TEXT.endStats({ ...state, level: state.player.level, score: scoreOf(state), time: view.runTime });
        body.textContent = [...result, ...(clear ? clearSummary(clear) : [])].join("\n");
        record.textContent = view.lastRank >= 0 ? TEXT.newRecord(view.lastRank) : "";
        setKeyText(hint, view.retry ? TEXT.retryHint : view.achievementSummary ? ACHIEVEMENT_TEXT.runNext : TEXT.endHint);
        if (state.checkpoint) retryButton.textContent = TEXT.retry({ ...state.checkpoint, level: state.checkpoint.player.level });
      } else {
        title.textContent = TEXT.gameTitle;
        title.style.color = THEME.accent;
        body.textContent = TEXT.gameSubtitle;
        record.textContent = "";
        setKeyText(begin, view.resumable ? TEXT.continueHint({ ...state, level: state.player.level }) : TEXT.titleHint);
      }
      retryButton.style.display = giveUpButton.style.display = view.retry ? "inline-block" : "none";
      scores.style.display = ended && !view.retry ? "block" : "none"; // やり直すかを選ぶ間は、まだ記録していない
      fresh.style.display = view.resumable ? "block" : "none";
      starts.style.display = actions.style.display = ended ? "none" : "flex";
      hint.style.display = ended ? "block" : "none";
      log.style.display = ended ? "none" : "flex";
      scores.textContent = [TEXT.highScoresTitle, ...scoreRows(view.highScores)].join("\n");
    },
  };
}

/** 中央に並べ、入らなければ折り返す @param {HTMLElement[]} items @returns {HTMLElement} */
function group(items) {
  const el = document.createElement("div");
  Object.assign(el.style, { display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.4em", width: TITLE_WIDTH });
  el.append(...items);
  return el;
}
