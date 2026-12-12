// 特性（GD 86 章）: 種族が生まれつき持つ、いつも働く力。敵のときも仲間のときも同じ。種族の talent に id を書く。

/** @typedef {"rebirth" | "mirror" | "wrath" | "leech"} TalentId */

/**
 * amount は量: rebirth 立ち上がる HP の割合 / mirror はね返す割合 / wrath 攻撃の倍率（HP が最大の below 以下のとき） / leech 回復する割合
 * @type {Readonly<Record<TalentId, Readonly<{ name: string, amount: number, below?: number, desc: string }>>>}
 */
export const TALENTS = Object.freeze({
  rebirth: Object.freeze({ name: "暁のよみがえり", amount: 0.5, desc: "倒れても 1 度だけ、最大 HP の半分で立ち上がる（仲間は階ごとに 1 度）" }),
  mirror: Object.freeze({ name: "鏡の肌", amount: 0.35, desc: "通常の攻撃で受けたダメージの 35% を相手にはね返す" }),
  wrath: Object.freeze({ name: "逆鱗", amount: 1.5, below: 0.5, desc: "HP が半分以下の間、攻撃が 1.5 倍になる" }),
  leech: Object.freeze({ name: "夜の渇き", amount: 0.35, desc: "通常の攻撃で与えたダメージの 35% だけ HP を回復する" }),
});

export const TALENT_TEXT = Object.freeze({
  /** スキルの列・図鑑に出す札 @param {string} name */
  chip: (name) => `特性: ${name}`,
  /** @param {string} name @param {string} desc */
  tip: (name, desc) => `特性: ${name}\n${desc}`,
  /** @param {string} name @param {string} desc */
  dex: (name, desc) => `特性: ${name} — ${desc}`,
  /** @param {string} name */
  rebirth: (name) => `${name}は炎に包まれ、灰の中から立ち上がった！`,
  /** @param {string} to @param {number} damage */
  mirror: (to, damage) => `鏡の肌が${to}の攻撃をはね返した。${damage} のダメージ。`,
});
