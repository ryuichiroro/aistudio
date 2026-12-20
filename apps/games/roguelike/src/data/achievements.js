// 実績（GD 188 章）。足すときは ACHIEVEMENTS に 1 件足す。新しい種類の条件は core/achievements.js の CONDITIONS にも足す。

/**
 * @typedef {object} Achievement
 * @property {string} id 保存に入る識別子（変えない）
 * @property {string} name 表示名
 * @property {string} note 達成したあとに出す説明
 * @property {string} condition まだのときに出す条件（ごほうびは書かない）
 * @property {"clear" | "topAlly" | "nushi" | "fuse"} when 達成の条件の種類（topAlly は個体値ランクが TOP_ALLY_RANK の仲間がいる、nushi はぬしを累計 NUSHI_GOAL 体仲間にした、fuse は仲間の合成値が FUSE_GOAL 以上）
 * @property {import("./dungeons.js").DungeonId} [unlocks] 達成すると選べるようになるダンジョン
 * @property {number} [departSlots] 達成すると、出発時にストックから連れて行ける数（ないうちは EXPEDITIONS.departSlots）
 * @property {number} [fuseUp] 達成すると、合成 1 回で上がる合成値に足す数（上限は data/fuse.js の FUSE.max のまま）
 * @property {string} log 達成したときのログ
 */

/** 実績「至高の相棒」の条件になる個体値ランク */
export const TOP_ALLY_RANK = "SS";

/** 実績「ぬし使い」の条件になる、仲間にしたぬしの累計（冒険をまたいで数える） */
export const NUSHI_GOAL = 3;

/** 実績「極みの合成」の条件になる、仲間の合成値 */
export const FUSE_GOAL = 99;

/** @type {readonly Readonly<Achievement>[]} */
export const ACHIEVEMENTS = Object.freeze([
  Object.freeze({
    id: "firstClear", name: "初踏破", note: "はじめてダンジョンを踏破した証。", condition: "ダンジョンをクリアする", when: "clear", unlocks: "hard",
    log: "実績『初踏破』を達成！ 強敵ダンジョンが解放された",
  }),
  Object.freeze({
    id: "topAlly", name: "至高の相棒", note: "個体値ランク SS の仲間とめぐり会った証。", condition: "仲間の個体値ランクが SS になる", when: "topAlly", departSlots: 2,
    log: "実績『至高の相棒』を達成！ ストックから2体連れて行けるようになった",
  }),
  Object.freeze({
    id: "nushiTamer", name: "ぬし使い", note: "何体ものぬしに認められた証。", condition: `ぬしを累計${NUSHI_GOAL}体仲間にする`, when: "nushi", unlocks: "nushiDen",
    log: "実績『ぬし使い』を達成！ ぬしの巣窟が解放された",
  }),
  Object.freeze({
    id: "fuseMaster", name: "極みの合成", note: "合成を極めた証。", condition: `合成で＋${FUSE_GOAL} に到達する`, when: "fuse", fuseUp: 1,
    log: "実績『極みの合成』を達成！ 合成の極意を身につけた",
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
  /** @param {number} slots */
  departSlots: (slots) => `出発時にストックから${slots}体連れて行ける`,
  /** @param {number} up */
  fuseUp: (up) => `合成の極意（合成するときの＋の上がり幅が ${up} 増える）`,
  /** @param {string} text */
  condition: (text) => `条件: ${text}`,
});

/** 達成状態の保存先（途中セーブとは別のキー） */
export const ACHIEVEMENT_STORE = Object.freeze({ key: "aistudio.roguelike.achievements", version: 1 });
