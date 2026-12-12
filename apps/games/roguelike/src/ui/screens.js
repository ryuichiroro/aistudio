// タイトル画面とクリア / ゲームオーバー画面（盤面の上に重ねる）。どちらもハイスコアを出す。描画のみ。
import { THEME, TEXT } from "../data/view.js";
import { DEX_TEXT } from "../data/dex.js";
import { GUIDE_TEXT } from "../data/guide.js";
import { createChangelog } from "./changelog.js";
import { setKeyText } from "./key-text.js";
import { scoreOf } from "../core/progress.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */
/** @typedef {{ started: boolean, highScores: readonly ScoreEntry[], lastRank: number, runTime: number | null, resumable: boolean }} ScreenView lastRank は直前の冒険の順位（0 始まり、入らなければ −1）。runTime は直前の冒険の時間（秒）。resumable はタイトルの state が保存した続きか */

/**
 * 重ねる画面を作る。どこをタップしても onConfirm（開始・続きから / タイトルへ）。続きがあるタイトルでは「はじめから」ボタンで onNewGame。タイトルの「図鑑」ボタンで onOpenDex（GD 31 章）、「遊び方」ボタンで onOpenGuide（GD 49 章）。
 * @param {{ onConfirm: () => void, onNewGame: () => void, onOpenDex: () => void, onOpenGuide: () => void }} handlers
 * @returns {{ element: HTMLElement, update: (state: GameState, view: ScreenView, hold: boolean) => void }} hold の間は終了画面を出さない（最後の演出を見せる）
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
  const log = createChangelog(); // タイトルにだけ出す（GD 89 章）
  element.append(title, body, record, scores, hint, fresh, guideButton, dexButton, log);
  for (const el of [title, body, record, scores, hint, fresh, guideButton, dexButton]) el.style.flexShrink = "0"; // 低い画面では調整ログから縮める
  element.addEventListener("click", (e) => { e.stopPropagation(); handlers.onConfirm(); });

  return {
    element,
    update(state, view, hold) {
      const ended = state.status !== "playing";
      const shown = !view.started || (ended && !hold);
      element.style.display = shown ? "flex" : "none";
      element.dataset.screen = !shown ? "" : ended ? state.status : "title";
      if (!shown) return;
      if (ended) {
        const cleared = state.status === "cleared";
        title.textContent = cleared ? TEXT.clearTitle : TEXT.gameOverTitle;
        title.style.color = cleared ? THEME.accent : THEME.danger;
        body.textContent = TEXT.endStats({ ...state, level: state.player.level, score: scoreOf(state), time: view.runTime }).join("\n");
        record.textContent = view.lastRank >= 0 ? TEXT.newRecord(view.lastRank) : "";
        setKeyText(hint, TEXT.endHint);
      } else {
        title.textContent = TEXT.gameTitle;
        title.style.color = THEME.accent;
        body.textContent = TEXT.gameSubtitle;
        record.textContent = "";
        setKeyText(hint, view.resumable ? TEXT.continueHint({ ...state, level: state.player.level }) : TEXT.titleHint);
      }
      fresh.style.display = !ended && view.resumable ? "inline-block" : "none";
      dexButton.style.display = guideButton.style.display = ended ? "none" : "inline-block";
      log.style.display = ended ? "none" : "block";
      const rows = view.highScores.map((e, i) => TEXT.highScoreRow(i, e));
      scores.textContent = [TEXT.highScoresTitle, ...(rows.length > 0 ? rows : [TEXT.noHighScores])].join("\n");
    },
  };
}
