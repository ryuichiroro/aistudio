// 冒険の終わり（GD 261 章）: 最終パーティーに入れる倒れた仲間の範囲、ゲームオーバーの記録の保存先、終了画面と冒険の記録の大きさと文言。
import { SAVE_KEYS } from "./save-keys.js";

/** 大ボス戦でないときに、最後の戦いで倒れたとみなす長さ（終わる前のターン数。同じ階だけ） */
export const LAST_FIGHT_TURNS = 30;

/** ゲームオーバーの記録: 保存先のキー、データの形の版、残す件数 */
export const DEFEATS = Object.freeze({ key: SAVE_KEYS.defeats, version: 1, limit: 30 });

/** 絵の倍率（16 ドットの体に対して）: card は最終パーティーのカード、row は冒険の記録の閉じた行 */
export const FINAL_ART = Object.freeze({ card: 5, row: 2 });

export const END_TEXT = Object.freeze({
  cleared: "ダンジョン踏破！",
  dead: "ゲームオーバー",
  party: "最終パーティー",
  fallen: "最後の戦いで倒れた",
  swallowed: "飲み込まれていた",
  /** @param {string} rank */
  rank: (rank) => `ランク ${rank}`,
  /** @param {number} level */
  level: (level) => `Lv ${level}`,
  gear: "装備", skills: "技", none: "なし",
  score: "スコア",
  /** 結果の表（項目と値） @param {{ floor: number, level: number, turn: number, kills: number, recruits: number, time: string | null }} s time はダンジョン時間（測れていなければ null） @returns {[string, string][]} */
  stats: (s) => [["到達階", `${s.floor}F`], ["Lv", String(s.level)], ["ターン", String(s.turn)], .../** @type {[string, string][]} */ (s.time === null ? [] : [["ダンジョン時間", s.time]]), ["倒した数", String(s.kills)], ["仲間にした数", String(s.recruits)]],
  /** @param {number} seed */
  seed: (seed) => `シード ${seed}`,
  /** 一覧の中の、今回の記録の行 */
  nowMark: "→", now: "今回",
  toTitle: "タイトルへ{（Enter）}",
  toAchievements: "今回獲得した実績へ{（Enter）}",
  retry: "最後に触れた道しるべからやり直す{（Enter）}",
  /** やり直し（GD 96 章） @param {{ floor: number, level: number, turn: number }} s */
  retryTo: (s) => `戻る先: ${s.floor}F・Lv ${s.level}・ターン ${s.turn}`,
  retryNote: "やり直せるのは 1 回の冒険で 1 度だけ。自分と仲間は、その時の姿で全回復して目を覚ます",
  giveUp: "やり直さずに終わる",
});

/** 冒険の記録（記録の画面） */
export const RUN_TEXT = Object.freeze({
  title: "冒険の記録",
  none: "まだ冒険の記録がありません。",
  won: "踏破", lost: "力尽きた",
  /** @param {number} floor */
  floor: (floor) => `${floor}F`,
  /** @param {number} score */
  score: (score) => `スコア ${score}`,
  /** @param {number} turns @param {number} seed */
  result: (turns, seed) => `${turns}ターン　シード ${seed}`,
});
