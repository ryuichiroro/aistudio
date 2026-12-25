// 冒険の終わりの 2 枚の窓（GD 261 章）: 終了画面（クリア・ゲームオーバー・やり直すかの選択）と「今回獲得した実績」。幕は ui/screens.js、見た目は ending.css。描画のみ。
import { finalParty } from "../core/final-party.js";
import { scoreOf } from "../core/progress.js";
import { ACHIEVEMENT_TEXT } from "../data/achievements.js";
import { END_TEXT as T } from "../data/ending.js";
import { EXPEDITION_TEXT } from "../data/expeditions.js";
import { TEXT } from "../data/view.js";
import { runAchievementCards } from "./achievements.js";
import { createButton } from "./button.js";
import { createFinalCards, part } from "./final-cards.js";
import { setPhrases } from "./phrase.js";
import { bossLine, recordHeading, scoreList } from "./records.js";
import { createWindow } from "./window.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {Pick<import("./screens.js").ScreenView, "highScores" | "lastRank" | "runTime" | "retry" | "achievementSummary">} EndView */

/** 結果の表 @param {[string, string][]} rows */
function table(rows) {
  const box = part("end-party"), list = part("end-stats");
  list.append(...rows.map(([label, value]) => {
    const cell = part("end-stat");
    cell.append(part("end-label", label, "span"), part("end-value", value, "span"));
    return cell;
  }));
  box.append(list);
  return box;
}

/** ボタン。窓の余白を押したことにはしない @param {string} label @param {() => void} action @param {import("./button.js").ButtonKind} kind @param {string} [sound] */
const button = (label, action, kind, sound) => createButton(label, (e) => { e.stopPropagation(); action(); }, { kind, ...(sound ? { sound } : {}) });

/**
 * 終了画面の窓を作る。やり直すかを選ぶ間を除き、窓の中の余白を押しても先に進む。
 * @param {{ onConfirm: () => void, onRetry: () => void, onGiveUp: () => void, onExpedition: (kind: "register") => void }} handlers
 */
export function createEndWindow(handlers) {
  const win = createWindow("ending", { size: "large", tag: "section" });
  const status = part("end-status");
  status.setAttribute("role", "status");
  win.pin([], [status]);
  let asking = false;
  win.element.addEventListener("click", () => { if (!asking) handlers.onConfirm(); });
  /** 今出しているもの。変わったときだけ作り直す @type {readonly unknown[]} */
  let drawn = [];

  return {
    element: win.element,
    /** @param {GameState} state @param {EndView} view @param {Pick<import("./screens.js").ExpeditionView, "current" | "clearNotice" | "canRegister">} progress */
    update(state, view, { current, clearNotice, canRegister }) {
      const key = [state, view.retry, view.highScores, view.lastRank, view.runTime, view.achievementSummary, current, clearNotice, canRegister];
      win.show(true);
      if (key.every((value, i) => value === drawn[i])) return;
      const top = state === drawn[0] && view.retry === drawn[1] ? win.body.scrollTop : 0;
      drawn = key;
      asking = view.retry;
      const cleared = state.status === "cleared";
      win.heading(cleared ? T.cleared : T.dead);
      win.line(cleared ? "normal" : "alert");
      win.element.setAttribute("aria-label", cleared ? T.cleared : T.dead);
      win.foot.dataset.retry = String(view.retry);
      status.textContent = view.retry ? "" : clearNotice;
      const score = part("end-score");
      score.append(part("end-label", T.score, "span"), part("end-points", String(scoreOf(state)), "span"), ...(view.lastRank >= 0 && !view.retry ? [part("end-rank", TEXT.newRecord(view.lastRank), "span")] : []));
      win.body.replaceChildren(
        recordHeading(T.party), createFinalCards(finalParty(state)),
        ...(cleared && current ? [part("end-boss", bossLine(current))] : []), score,
        table(T.stats({ ...state, level: state.player.level, time: view.runTime === null ? null : TEXT.playTime(view.runTime) })), part("end-seed", T.seed(state.seed)),
        ...(view.retry ? [] : [recordHeading(TEXT.highScoresTitle), scoreList(view.highScores, view.lastRank)]), // やり直すかを選ぶ間は、まだ記録していない
      );
      if (view.retry && state.checkpoint) {
        const note = part("end-retry");
        note.append(part("end-back", T.retryTo({ ...state.checkpoint, level: state.checkpoint.player.level })), setPhrases(part("end-once"), T.retryNote));
        win.actions([button(T.retry, handlers.onRetry, "decide"), note, button(T.giveUp, handlers.onGiveUp, "danger", "cancel")]);
      } else {
        const next = button(view.achievementSummary ? T.toAchievements : T.toTitle, handlers.onConfirm, canRegister && cleared ? "normal" : "decide");
        win.actions([...(canRegister && cleared ? [button(EXPEDITION_TEXT.register, () => handlers.onExpedition("register"), "decide")] : []), next]);
      }
      win.body.scrollTop = top;
    },
    hide() { win.show(false); drawn = []; asking = false; },
    asking: () => asking,
  };
}

/**
 * 「今回獲得した実績」の窓を作る。「名乗る」とボタンのほかを押すと、トップへ戻る。
 * @param {{ titles: () => import("./achievements.js").Titles, onWear: (id: string | null) => void, onConfirm: () => void }} handlers
 */
export function createRunAchievements(handlers) {
  const win = createWindow("run-achievements", { size: "large", tag: "section" });
  win.heading(ACHIEVEMENT_TEXT.runTitle);
  win.element.setAttribute("aria-label", ACHIEVEMENT_TEXT.runTitle);
  win.element.addEventListener("click", handlers.onConfirm);
  const close = button(ACHIEVEMENT_TEXT.runClose, handlers.onConfirm, "decide");
  win.actions([close]);
  /** 今出している実績と、そのとき名乗っていた称号。変わったら作り直す @type {{ rows: unknown, worn: string | undefined }} */
  let drawn = { rows: null, worn: undefined };

  return {
    element: win.element,
    /** 上下左右の入力で移るボタン（名乗る・トップへ戻る） @returns {HTMLElement[]} */
    buttons: () => [...win.element.querySelectorAll("button")],
    /** @param {readonly import("./achievements.js").RunAchievementRow[]} rows */
    update(rows) {
      win.show(true);
      const { worn } = handlers.titles();
      if (drawn.rows === rows && drawn.worn === worn?.id) return;
      const again = drawn.rows === rows, top = again ? win.body.scrollTop : 0;
      const focused = again && win.body.contains(document.activeElement);
      drawn = { rows, worn: worn?.id };
      win.body.replaceChildren(...runAchievementCards(rows, worn, handlers.onWear));
      win.body.scrollTop = top;
      if (focused) close.focus({ preventScroll: true }); // 押した「名乗る」は「名乗り中」に変わって消える
    },
    hide() { win.show(false); drawn = { rows: null, worn: undefined }; },
  };
}
