// 仲間のクラス（GD 157 章）: 仲間になったときに選ぶ。伸びやすさ（成長率の倍率）・狙われやすさ・スキルのクールタイムの短縮。足すときは CLASSES に 1 件。

/**
 * @typedef {"tank" | "attacker" | "support"} ClassId
 * @typedef {object} AllyClass
 * @property {ClassId} id state に入る識別子（Ally.role）
 * @property {string} name 表示名
 * @property {string} mark カードと仲間の欄に出す短い印
 * @property {string} desc 選ぶ画面の説明
 * @property {Readonly<{ hp: number, atk: number, def: number, spd: number, luk: number }>} growth 成長率に掛ける倍率（1 で変わらない）
 * @property {number} taunt 敵が相手を選ぶとき、この分だけ近くにいるとみなす（マス。0 で変わらない）
 * @property {Readonly<{ attack: number, support: number }>} cut 攻撃スキル・補助スキルのクールタイムを縮めるターン数（最低 CLASS_RULES.minCooldown は残る）
 */

/** @param {AllyClass} c @returns {Readonly<AllyClass>} */
const allyClass = (c) => Object.freeze({ ...c, growth: Object.freeze({ ...c.growth }), cut: Object.freeze({ ...c.cut }) });

/** @type {readonly Readonly<AllyClass>[]} */
export const CLASSES = Object.freeze([
  allyClass({
    id: "tank", name: "タンク", mark: "盾", desc: "防御と HP が伸びやすく、攻撃と速さが伸びにくい。敵に狙われやすい",
    growth: { hp: 1.3, atk: 0.8, def: 1.35, spd: 0.8, luk: 1 }, taunt: 2.5, cut: { attack: 0, support: 0 },
  }),
  allyClass({
    id: "attacker", name: "アタッカー", mark: "剣", desc: "攻撃と速さが伸びやすい。攻撃スキルのクールタイム −1",
    growth: { hp: 1, atk: 1.3, def: 1, spd: 1.3, luk: 1 }, taunt: 0, cut: { attack: 1, support: 0 },
  }),
  allyClass({
    id: "support", name: "サポート", mark: "援", desc: "HP と速さが少し伸びやすい。回復・治療・強化・弱体スキルのクールタイム −3",
    growth: { hp: 1.15, atk: 1, def: 1, spd: 1.15, luk: 1 }, taunt: 0, cut: { attack: 0, support: 3 },
  }),
]);

/** 「おすすめ」の札: 文言と、星のドット絵（# が星） */
export const RECOMMEND_BADGE = Object.freeze({
  text: "おすすめ",
  star: Object.freeze(["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", ".#...#."]),
});

/**
 * クラスとスキル選択の決まり: minCooldown クラスで縮めても残るクールタイム、freeSkills 選ばずに覚えるスキルの数（3 つ目からは選ぶ）、
 * choices スキルの候補の数、attackKinds・supportKinds クールタイムの短縮で攻撃・補助とみなすスキルの種類
 */
export const CLASS_RULES = Object.freeze({
  tankSwapInterval: 2, // 交換した次のターンも再交換しない（全タンク共通）
  tankDangerRange: 2, // 1歩で接敵できる敵
  minCooldown: 1, freeSkills: 2, choices: 2,
  attackKinds: Object.freeze(["strike", "ranged", "area"]),
  supportKinds: Object.freeze(["heal", "buff", "cure", "hex"]),
  /** 補助スキルを使う目安: healBelow HP がこの割合を切った味方を回復、buffWithin 見えている敵がこのマス以内なら能力アップ（サポートは早めに使う） */
  ai: Object.freeze({ normal: Object.freeze({ healBelow: 0.5, buffWithin: 3 }), support: Object.freeze({ healBelow: 0.75, buffWithin: 7 }) }),
});

/**
 * id からクラスを引く（無い・知らない id は null）。
 * @param {string | undefined} id
 * @returns {Readonly<AllyClass> | null}
 */
export function classById(id) {
  return CLASSES.find((c) => c.id === id) ?? null;
}

/** クラスとスキルの選択の文言（ログと選ぶ画面） */
export const CLASS_TEXT = Object.freeze({
  /** @param {string} name */
  reviveTitle: (name) => `${name}がよみがえった。クラスを選び直してください`,
  /** @param {string} name */
  classTitle: (name) => `${name}が仲間になった。クラスを選んでください`,
  /** クラスを選ぶ画面の説明（GD 220 章） */
  about: "クラスとは: 仲間の戦い方を決める役割。能力の伸び方や、スキルを使ったあとの待ち時間が変わる。決めたあとは変えられない（倒れて復活したときは選び直す）",
  /** 解放した直後の選択の見出し（GD 220 章） */
  unlocked: "クラスが解放された！ 仲間の役割を選ぼう",
  /** @param {number} step @param {number} all @param {string} name */
  unlockTitle: (step, all, name) => `${step}/${all}　${name}のクラスを選んでください`,
  /** ロック中に仲間が加わったときのログ @param {number} goal @param {number} left */
  locked: (goal, left) => `仲間が${goal}体そろうとクラスを選べる（あと${left}体）。`,
  /** @param {string} name @param {string} cls */
  classChosen: (name, cls) => `${name}は${cls}になった。`,
  /** @param {string} name */
  skillAsk: (name) => `${name}が新しいスキルを覚えられる。どちらかを選んでください。`,
  /** @param {string} name */
  skillTitle: (name) => `${name}が覚えるスキルを選んでください`,
  /** @param {string} name */
  skillSkipped: (name) => `${name}は新しいスキルを覚えなかった。`,
  skip: "どちらも覚えない",
  current: "今の能力",
  hint: "{1〜3 で選ぶ}",
  skillHint: "{　番号で選ぶ・Esc で覚えない}",
  /** @param {number} i @param {string} name */
  option: (i, name) => `{${i + 1}. }${name}`,
  /**
   * クラスを選ぶ前と後の能力（今の Lv まで、選んだクラスで育ったとみなす。装備込み）。ui/stat-changes.js の表に出す。
   * @param {Readonly<Record<"hp" | "atk" | "def" | "spd", number>>} before
   * @param {Readonly<Record<"hp" | "atk" | "def" | "spd", number>>} after
   */
  stats: (before, after) => /** @type {const} */ ([["hp", "HP"], ["atk", "攻撃"], ["def", "防御"], ["spd", "速さ"]])
    .map(([k, label]) => ({ label, before: before[k], after: after[k] })),
  /** @param {string} name */
  cured: (name) => `${name}の体から悪いものが抜けた。`,
});
