// 主人公のパッシブ（GD 47 章）: レベルアップで選ぶと、ずっと効く。同じものを max まで重ねられ、量は足し算。足すときは PASSIVES に 1 件足す（新しい効果なら core で passiveAmount を読む）。

/**
 * @typedef {"atk" | "def" | "hp" | "regen" | "crit" | "evade" | "haste" | "recruit" | "lead" | "harvest" | "leech" | "ailHunt" | "ailGuard" | "nushiCall"} PassiveEffect
 * atk・def・hp: 能力値 ×(1 + 量)（装備込み） / regen: 自然回復 ×(1 + 量) / crit: 通常の攻撃が量の確率で 2 倍 / evade: 敵の通常の攻撃を量の確率でかわす /
 * haste: スキルのクールタイム −量（最低 1） / recruit: 仲間率 +量 / lead: 仲間の攻撃とスキルの威力 ×(1 + 量) / harvest: 自分で敵を倒すと HP を最大の量だけ回復 /
 * （GD 158 章）leech: 与えたダメージの量だけ回復 / ailHunt: 状態異常の敵へのダメージ ×(1 + 量) / ailGuard: 状態異常の敵から受けるダメージ ×(1 − 量) / nushiCall: ぬしの出現率 ×(1 + 量)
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
  { id: "leech", name: "回復攻撃", desc: "与えたダメージの 15% だけ HP を回復する", effect: "leech", amount: 0.15, max: 3 },
  { id: "ailHunt", name: "弱みを突く", desc: "状態異常の敵へのダメージ +10%", effect: "ailHunt", amount: 0.1, max: 5 },
  { id: "ailGuard", name: "乱れを見切る", desc: "状態異常の敵から受けるダメージ −10%", effect: "ailGuard", amount: 0.1, max: 5 },
  { id: "nushiCall", name: "ぬし寄せ", desc: "ぬしが出やすくなる（1 つで 2 倍、2 つで 3 倍）", effect: "nushiCall", amount: 1, max: 2 },
]).map((p) => Object.freeze(p)));

/** 重ねたときの限り（GD 158 章）: guardMin 乱れを見切るで受けるダメージの倍率の下限、nushiMax ぬし寄せの倍率の上限 */
export const PASSIVE_LIMITS = Object.freeze({ guardMin: 0.5, nushiMax: 3 });

/**
 * 探索で手に入るパッシブ（GD 158 章）: ダンジョンごとの、1 階あたりの平均の数。from の階から次の段までその値（深い段ほど後ろ）。
 * まだ作っていないダンジョン（deep・trial・endless）は、作るときにこの値を使う。今の冒険は current のダンジョン。
 */
export const PASSIVE_FINDS = Object.freeze({
  current: "cave",
  dungeons: Object.freeze({
    cave: Object.freeze([Object.freeze({ from: 1, perFloor: 2 })]),
    deep: Object.freeze([Object.freeze({ from: 1, perFloor: 1.5 })]),
    trial: Object.freeze([Object.freeze({ from: 1, perFloor: 2.5 })]),
    endless: Object.freeze([Object.freeze({ from: 1, perFloor: 1 }), Object.freeze({ from: 11, perFloor: 0.5 })]),
  }),
  /** 触れたときの候補の数 */
  choices: 3,
  /** 選択肢の Lv の代わりに使う印（レベルアップでなく授けの石の選択） */
  level: 0,
});

/** 授けの石の文言 */
export const SHRINE_TEXT = Object.freeze({
  touched: "授けの石に触れた。力が流れこんでくる……",
  empty: "授けの石に触れたが、もう身につけられる力は残っていない。",
  title: "授けの石: 身につける力を 1 つ選ぶ",
});

/**
 * dungeon の floor 階での、探索で手に入るパッシブの 1 階あたりの平均の数。
 * @param {keyof typeof PASSIVE_FINDS.dungeons} dungeon
 * @param {number} floor
 * @returns {number}
 */
export function passivesPerFloor(dungeon, floor) {
  return PASSIVE_FINDS.dungeons[dungeon].filter((s) => s.from <= floor).at(-1)?.perFloor ?? 0;
}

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
