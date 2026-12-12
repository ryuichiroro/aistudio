// 主人公のパッシブ（GD 47 章）: レベルアップで選ぶと、ずっと効く。同じものを max まで重ねられ、量は足し算。足すときは PASSIVES に 1 件足す（新しい効果なら core で passiveAmount を読む）。

/**
 * @typedef {"atk" | "def" | "hp" | "regen" | "crit" | "evade" | "haste" | "recruit" | "lead" | "harvest"} PassiveEffect
 * atk・def・hp: 能力値 ×(1 + 量)（装備込み） / regen: 自然回復 ×(1 + 量) / crit: 通常の攻撃が量の確率で 2 倍 / evade: 敵の通常の攻撃を量の確率でかわす /
 * haste: スキルのクールタイム −量（最低 1） / recruit: 仲間率 +量 / lead: 仲間の攻撃とスキルの威力 ×(1 + 量) / harvest: 自分で敵を倒すと HP を最大の量だけ回復
 * @typedef {{ id: string, name: string, desc: string, effect: PassiveEffect, amount: number, max: number }} Passive amount は 1 つ分の量、max は重ねられる数
 */

/** @type {readonly Readonly<Passive>[]} */
export const PASSIVES = Object.freeze(/** @type {Passive[]} */ ([
  { id: "might", name: "腕力", desc: "攻撃 +8%", effect: "atk", amount: 0.08, max: 3 },
  { id: "guard", name: "頑丈", desc: "防御 +8%", effect: "def", amount: 0.08, max: 3 },
  { id: "vigor", name: "体力", desc: "最大 HP +10%", effect: "hp", amount: 0.1, max: 3 },
  { id: "recovery", name: "早い治り", desc: "自然回復が 50% 速くなる", effect: "regen", amount: 0.5, max: 2 },
  { id: "keen", name: "見切りの目", desc: "通常の攻撃が 8% で 2 倍のダメージになる", effect: "crit", amount: 0.08, max: 3 },
  { id: "nimble", name: "軽い身のこなし", desc: "敵の通常の攻撃を 5% でかわす", effect: "evade", amount: 0.05, max: 3 },
  { id: "focus", name: "集中", desc: "スキルのクールタイムが 1 短くなる（最低 1）", effect: "haste", amount: 1, max: 1 },
  { id: "kindly", name: "人なつこさ", desc: "仲間になりやすくなる（+5%）", effect: "recruit", amount: 0.05, max: 2 },
  { id: "leader", name: "導き手", desc: "仲間の攻撃とスキルの威力 +10%", effect: "lead", amount: 0.1, max: 3 },
  { id: "harvest", name: "勝ちどき", desc: "自分で敵を倒すと HP を最大の 5% 回復する", effect: "harvest", amount: 0.05, max: 2 },
]).map((p) => Object.freeze(p)));

/** レベルアップの選択肢の数: スキルとパッシブ（足りなければ、もう片方で埋める） */
export const LEVEL_CHOICE = Object.freeze({ skills: 2, passives: 1 });

/**
 * id からパッシブを引く。
 * @param {string} id
 * @returns {Readonly<Passive>}
 */
export function passiveById(id) {
  const found = PASSIVES.find((p) => p.id === id);
  if (!found) throw new Error(`passiveById: 不明なパッシブ ${id}`);
  return found;
}
