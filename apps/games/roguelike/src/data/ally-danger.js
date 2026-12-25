// 仲間が危ないときの知らせと、倒れた原因の文（GD 216 章）。
/** ratio 以下で「危ない」と 1 回知らせ、clear を超えて戻るまでは繰り返さない（最大 HP に対する割合。境目で何度も出ないよう、戻る側を少し高くする） */
export const ALLY_DANGER = Object.freeze({ ratio: 0.3, clear: 0.4 });

export const ALLY_DANGER_TEXT = Object.freeze({
  /** @param {string} name @param {number} hp @param {number} max */
  log: (name, hp, max) => `${name}が危ない！（HP ${hp}/${max}）`,
  card: "危ない！ HP が少ない",
  /** 色のほかに付ける印（名前の前・タブ） */
  mark: "！",
});

/** 倒れた原因 */
export const DOWN_CAUSE = Object.freeze({
  /** @param {string} by */
  attack: (by) => `${by}の攻撃`,
  /** @param {string} by @param {string} skill */
  skill: (by, skill) => `${by}の「${skill}」`,
  /** @param {string} by */
  omen: (by) => `${by}の予告攻撃`,
  /** @param {string} by */
  counter: (by) => `${by}の反撃`,
  poison: "毒",
  burn: "炎上",
});
