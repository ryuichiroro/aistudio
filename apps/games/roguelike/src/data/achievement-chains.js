// 実績の続きもの（GD 259 章）: 実績画面の一覧で 1 行にまとめる組。見せ方だけで、判定・保存・達成の数には関係しない。
// 続きものの実績を足したら、ここの steps にも id を足す。組に入れない実績は、今までどおり 1 件 1 行で出る。

/**
 * @typedef {object} AchievementChain
 * @property {string} id 組の識別子（保存しない。実績の id と重ねない）
 * @property {string} name 一覧に出す組の名前（ごほうびは書かない）
 * @property {readonly string[]} steps 実績の id（段の順。最初の段の場所に並ぶ）
 */

/** @param {string} id @param {string} name @param {...string} steps @returns {Readonly<AchievementChain>} */
const chain = (id, name, ...steps) => Object.freeze({ id: `chain-${id}`, name, steps: Object.freeze(steps) });

/** @type {readonly Readonly<AchievementChain>[]} */
export const ACHIEVEMENT_CHAINS = Object.freeze([
  chain("fuse", "合成", "firstFuse", "fuseMaster", "fuseExpert", "fusePeak"),
  chain("dungeon", "ダンジョン", "firstGuard", "secondFloor", "lastFloor"),
  chain("nushi", "ぬし", "nushiMet", "nushiAlly", "nushiTamer", "nushiLine", "nushiLoved"),
  chain("lord", "ぬし専用", "lordMet", "lordAlly"),
  chain("shiny", "色違い", "shinyMet", "shinyAlly", "shinyTrio", "shinyParade"),
  chain("party", "仲間の数", "firstRecruit", "fullParty"),
  chain("rank", "SS ランク", "topAlly", "topTeam"),
  chain("boss", "大ボス", "bossMonsters1", "bossMonsters2", "bossMonsters3", "bossMonsters4", "bossMonsters5"),
  chain("clear", "クリア", "firstClear", "clearVeteran", "clearLegend", "clearParade"),
  chain("support", "援護", "allySupport", "supportTrust", "supportBreath"),
  chain("hit", "一撃", "bigHit", "hitRock", "hitSky"),
  chain("hero", "主人公", "heroDuo", "heroTrio"),
]);

/** 組の行と、開いた中の文言 */
export const CHAIN_TEXT = Object.freeze({
  /** 達成した段の数 @param {number} got @param {number} all */
  count: (got, all) => `${got}/${all}`,
  /** まだの段のうち、最初のものの短い条件 @param {string} brief */
  next: (brief) => `次は ${brief}`,
  done: "達成済み",
  locked: "まだ",
});
