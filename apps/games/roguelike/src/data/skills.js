// スキル（GD 16 章）: 名前・効果・数値・種族ごとの習得候補。スキルを足すときは SKILLS に 1 件、覚えさせる種族の LEARNSETS に 1 行足す。

/**
 * @typedef {"strike" | "ranged" | "area" | "heal" | "buff" | "status"} SkillKind
 * @typedef {"sleep" | "poison" | "bind"} Ailment 眠り（動けない。攻撃を受けると起きる）・毒（毎ターン HP が減る）・足止め（動けないが攻撃はできる）
 * @typedef {object} Skill
 * @property {string} id
 * @property {string} name
 * @property {SkillKind} kind strike 隣の敵 / ranged 直線 2〜range マス先の敵（味方越しにも届く）/ area 周囲 8 マスの敵すべて / heal 自分か range 以内の味方 / buff 自分と range 以内の味方 / status range 以内の見えている敵
 * @property {number} cooldown 使ってから再び使えるまでのターン数
 * @property {string} desc 説明（ステータス画面・調べる）
 * @property {number} [power] 攻撃は攻撃力の倍率、回復は最大 HP に対する割合
 * @property {number} [range] 届く距離（マス）
 * @property {{ atk: number, def: number }} [buff] 能力アップの倍率
 * @property {Ailment} [ail] 状態異常の種類
 * @property {number} [turns] 能力アップ・状態異常の続くターン数
 */

/** @type {readonly Readonly<Skill>[]} */
export const SKILLS = Object.freeze(/** @type {Skill[]} */ ([
  { id: "rockbreak", name: "岩くだき", kind: "strike", power: 1.6, cooldown: 4, desc: "隣の敵へ力をためた一撃（攻撃 ×1.6）" },
  { id: "needle", name: "飛び針", kind: "ranged", power: 0.9, range: 3, cooldown: 3, desc: "まっすぐ 3 マス先までの敵を撃つ（攻撃 ×0.9）。味方越しにも届く" },
  { id: "sparks", name: "火の粉まき", kind: "ranged", power: 1.2, range: 2, cooldown: 4, desc: "まっすぐ 2 マス先の敵に熱い粉を浴びせる（攻撃 ×1.2）。味方越しにも届く" },
  { id: "whirl", name: "つむじ払い", kind: "area", power: 0.8, cooldown: 5, desc: "周りの敵すべてを払う（攻撃 ×0.8）" },
  { id: "soothe", name: "いやしの息", kind: "heal", power: 0.35, range: 2, cooldown: 6, desc: "自分か 2 マス以内の味方の HP を最大の 35% 回復" },
  { id: "rally", name: "たけり声", kind: "buff", buff: { atk: 1.3, def: 1 }, range: 2, turns: 5, cooldown: 9, desc: "自分と 2 マス以内の味方の攻撃を 5 ターン 1.3 倍" },
  { id: "shell", name: "甲羅がため", kind: "buff", buff: { atk: 1, def: 1.5 }, range: 0, turns: 5, cooldown: 8, desc: "自分の防御を 5 ターン 1.5 倍" },
  { id: "drowse", name: "まどろみ粉", kind: "status", ail: "sleep", range: 2, turns: 3, cooldown: 7, desc: "2 マス以内の敵を 3 ターン眠らせる（攻撃を受けると起きる）" },
  { id: "venom", name: "にじみ毒", kind: "status", ail: "poison", range: 1, turns: 5, cooldown: 5, desc: "隣の敵を 5 ターン毒にする（毎ターン HP が減る。HP 1 で止まる）" },
  { id: "vines", name: "つる縛り", kind: "status", ail: "bind", range: 2, turns: 3, cooldown: 6, desc: "2 マス以内の敵の足を 3 ターン止める（攻撃はできる）" },
]).map((s) => Object.freeze(s)));

/** 種族ごとの習得候補（覚えられる Lv）。fixed は出現時に必ず持つスキル（ボス） */
export const LEARNSETS = Object.freeze(/** @type {Record<string, { learn: readonly { id: string, level: number }[], fixed?: readonly string[] }>} */ ({
  mokori: { learn: [{ id: "whirl", level: 3 }, { id: "soothe", level: 5 }, { id: "rally", level: 8 }] },
  tsunousa: { learn: [{ id: "rockbreak", level: 2 }, { id: "needle", level: 4 }, { id: "rally", level: 7 }] },
  karatoge: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 4 }, { id: "vines", level: 7 }] },
  hibachi: { learn: [{ id: "sparks", level: 3 }, { id: "venom", level: 4 }, { id: "drowse", level: 6 }] },
  tsuchikure: { learn: [{ id: "shell", level: 3 }, { id: "vines", level: 5 }, { id: "rockbreak", level: 7 }, { id: "whirl", level: 9 }] },
  kazekiri: { learn: [{ id: "needle", level: 4 }, { id: "whirl", level: 6 }, { id: "sparks", level: 8 }] },
  ooguro: { learn: [], fixed: ["rockbreak", "whirl", "shell"] },
}));

/**
 * スキルの決まり: max 持てる数、learnChance レベルが 1 上がるごとに覚える確率、healBelow AI が回復を使う HP の割合、
 * poison 毒の 1 ターンの減り（最大 HP × ratio、最低 min。HP 1 で止まる）
 */
export const SKILL_RULES = Object.freeze({ max: 4, learnChance: 0.4, healBelow: 0.5, poison: Object.freeze({ ratio: 0.06, min: 1 }) });

/**
 * id からスキルを引く。
 * @param {string} id
 * @returns {Readonly<Skill>}
 */
export function skillById(id) {
  const found = SKILLS.find((s) => s.id === id);
  if (!found) throw new Error(`skillById: 不明なスキル ${id}`);
  return found;
}
