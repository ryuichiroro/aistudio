// ログの日本語の文言（GD 7 章）。core はここから文を作る。

/** 色違いの印（名前の横） */
export const SHINY_MARK = "✦";

export const MESSAGES = Object.freeze({
  /** @param {number} floor */
  arrive: (floor) => `${floor}F に降り立った。`,
  /** @param {string} name @param {number} damage */
  playerHit: (name, damage) => `${name}に ${damage} のダメージ。`,
  /** @param {string} name */
  playerMiss: (name) => `${name}に攻撃をかわされた。`,
  /** @param {string} name */
  defeat: (name) => `${name}を倒した！`,
  /** @param {string} name @param {number} damage */
  enemyHit: (name, damage) => `${name}の攻撃。${damage} のダメージを受けた。`,
  /** @param {string} name */
  enemyMiss: (name) => `${name}の攻撃をかわした。`,
  playerDown: "あなたは力尽きた……",
});
