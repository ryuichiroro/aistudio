// 状態異常「炎上」（GD 262 章）の数値と文言。残りターン（ail.burn）と段階（ail.burnStage）を別に持つ。動きは core/poison.js・core/skills.js・core/gear-effects.js。

/**
 * turns かけるたびに戻る残りターン、max 段階の上限、min 1 ターンの減りの下限、stokeAt あおぎ火を +3 の相手にかけ直す残りターン（これ以下）。
 * loss は段階 1・2・3 の 1 ターンの減り（最大 HP の割合。foe ふつうの敵とぬし・strong 中ボスとぬし専用モンスター・party 主人公と仲間・boss 大ボス。分け方は毒と同じ）、
 * hurt は段階 1・2・3 の敵が、主人公と仲間の攻撃と技から受けるダメージの増える割合
 */
export const BURN = Object.freeze({
  turns: 10, max: 3, min: 1, stokeAt: 3,
  loss: Object.freeze({ foe: Object.freeze([0.02, 0.04, 0.06]), strong: Object.freeze([0.01, 0.02, 0.03]), party: Object.freeze([0.01, 0.02, 0.03]), boss: Object.freeze([0.005, 0.01, 0.015]) }),
  hurt: Object.freeze([0.05, 0.1, 0.15]),
});

const percent = (/** @type {number} */ n) => `${Math.round(n * 1000) / 10}%`;
const each = (/** @type {readonly number[]} */ rates) => rates.map(percent).join("・");

/** 文言 */
export const BURN_TEXT = Object.freeze({
  /** 段階つきの名前 @param {number} stage */
  name: (stage) => `炎上+${stage}`,
  /** ログ（〜は…。） @param {number} stage */
  caught: (stage) => `燃え上がった（炎上+${stage}）`,
  /** 盤面とメニューの短い効果 @param {number} loss @param {number} hurt 受けるダメージの増える割合（味方なら 0） */
  brief: (loss, hurt) => `毎ターン ${loss} ダメージ${hurt > 0 ? `、受けるダメージ +${percent(hurt)}` : ""}`,
  /** 詳しい説明 @param {number} loss @param {number} hurt */
  tip: (loss, hurt) => `毎ターン ${loss} のダメージ${hurt > 0 ? `。主人公と仲間の攻撃と技から受けるダメージ +${percent(hurt)}` : ""}（毎ターンの量は最大 HP の、自分と仲間 ${each(BURN.loss.party)}、ふつうの敵 ${each(BURN.loss.foe)}、中ボス ${each(BURN.loss.strong)}、ボス ${each(BURN.loss.boss)}。燃やすたびに +${BURN.max} まで上がり、残りは ${BURN.turns} ターンに戻る）。HP が尽きると倒れる`,
  /** 札の中の段階 @param {number} stage */
  stage: (stage) => `+${stage}`,
  /** ログの 1 人分 @param {string} name @param {number} amount @param {number} stage @param {number | null} left 残りターン（この炎上で倒れるなら null） */
  part: (name, amount, stage, left) => `${name}に ${amount}〔+${stage}〕${left === null ? "" : left > 0 ? `（あと ${left} ターン）` : "（火が消えた）"}`,
  /** ログの 1 行 @param {readonly string[]} parts */
  log: (parts) => `炎上のダメージ: ${parts.join("、")}`,
});
