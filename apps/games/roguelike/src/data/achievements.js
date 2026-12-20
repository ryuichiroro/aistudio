// 実績（GD 188 章）。足すときは ACHIEVEMENTS に 1 件足す。新しい種類の条件は core/achievements.js の CONDITIONS にも足す。

/**
 * @typedef {object} Achievement
 * @property {string} id 保存に入る識別子（変えない）
 * @property {string} name 表示名
 * @property {string} note 達成したあとに出す説明
 * @property {string} condition まだのときに出す条件（ごほうびは書かない）
 * @property {"clear"} when 達成の条件の種類
 * @property {import("./dungeons.js").DungeonId} [unlocks] 達成すると選べるようになるダンジョン
 * @property {string} log 達成したときのログ
 */

/** @type {readonly Readonly<Achievement>[]} */
export const ACHIEVEMENTS = Object.freeze([
  Object.freeze({
    id: "firstClear", name: "初踏破", note: "はじめてダンジョンを踏破した証。", condition: "ダンジョンをクリアする", when: "clear", unlocks: "hard",
    log: "実績『初踏破』を達成！ 強敵ダンジョンが解放された",
  }),
]);

/** 実績画面の文言 */
export const ACHIEVEMENT_TEXT = Object.freeze({
  title: "実績",
  /** @param {number} done @param {number} all */
  count: (done, all) => `達成 ${done} / ${all}`,
  /** @param {string} name */
  achieved: (name) => `★ ${name}`,
  /** @param {string} name */
  unlocks: (name) => `解放: ${name}`,
  /** @param {string} text */
  condition: (text) => `条件: ${text}`,
});

/** 達成状態の保存先（途中セーブとは別のキー） */
export const ACHIEVEMENT_STORE = Object.freeze({ key: "aistudio.roguelike.achievements", version: 1 });
