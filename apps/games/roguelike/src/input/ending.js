// 冒険の終わり（GD 11・96 章）: 記録と、倒れたときに最後に触れた道しるべからやり直すか。判断だけをして、描画は ui に任せる。
import { addHighScore, scoreEntry } from "../core/highscores.js";
import { inDungeon } from "./in-dungeon.js";
import { canRetry, retry } from "../core/checkpoint.js";
import { runAchievementSummary } from "../ui/achievements.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/highscores.js").ScoreEntry} ScoreEntry */

/**
 * @param {object} ctx
 * @param {Pick<import("../ui/screens.js").ScreenView, "retry" | "runTime" | "highScores" | "lastRank" | "achievementSummary" | "achievementSummaryOpen">} ctx.view
 * @param {() => GameState} ctx.state
 * @param {(state: GameState) => void} ctx.setState
 * @param {(state: GameState | null) => void} ctx.save 途中セーブ（null は消す）
 * @param {Pick<ReturnType<typeof import("./run-clock.js").createRunClock>, "seconds" | "finish">} ctx.clock
 * @param {{ load: () => ScoreEntry[], save: (list: ScoreEntry[]) => unknown } | null} ctx.scores null なら記録しない（開発用）
 * @param {(time: number | null) => void} [ctx.onClear] クリアの確定時に記録する
 * @param {(time: number | null) => void} [ctx.onDefeat] 倒れて、やり直さずに終わったときに 1 回だけ記録する
 * @param {() => readonly string[]} [ctx.earned] 今回獲得した実績の id
 * @param {() => void} ctx.redraw
 */
export function createEnding({ view, state, setState, save, clock, scores, redraw, onClear, onDefeat, earned = () => [] }) {
  const refreshAchievements = () => { view.achievementSummary = runAchievementSummary(earned()); };
  /** 本当の終わり: 時計を止めて記録する */
  const finish = () => {
    view.retry = false;
    view.runTime = clock.finish();
    if (state().status === "cleared") onClear?.(view.runTime);
    else onDefeat?.(view.runTime);
    refreshAchievements();
    if (!scores) return;
    const result = addHighScore(scores.load(), inDungeon(scoreEntry(state(), view.runTime), state()));
    scores.save(result.list);
    view.highScores = result.list;
    view.lastRank = result.rank;
  };
  const flow = {
    /** クリア後のストック登録で実績を獲得したときも、次の画面に反映する */
    refreshAchievements,
    /** 終了画面での決定。道しるべからやり直すか、獲得画面を開くか、タイトルに戻る @param {() => void} toTitle */
    confirm(toTitle) {
      if (view.retry) { flow.retry(); return; }
      if (view.achievementSummary && !view.achievementSummaryOpen) {
        view.achievementSummaryOpen = true;
        redraw();
        return;
      }
      view.achievementSummary = null;
      view.achievementSummaryOpen = false;
      toTitle();
    },
    /** 倒れたか、クリアした。やり直せるなら、選ぶまで記録しない。選ばずに閉じても、やり直しから続けられるように保存しておく */
    ended() {
      if (!canRetry(state())) { finish(); save(null); return; }
      view.retry = true;
      view.lastRank = -1;
      view.runTime = clock.seconds();
      save(retry(state()));
    },
    /** 最後に触れた道しるべからやり直す */
    retry() {
      if (!view.retry) return;
      view.retry = false;
      setState(retry(state()));
      save(state());
      redraw();
    },
    /** やり直さずに終わる */
    giveUp() {
      if (!view.retry) return;
      save(null);
      finish();
      redraw();
    },
  };
  return flow;
}
