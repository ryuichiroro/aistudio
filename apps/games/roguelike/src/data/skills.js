// スキル（GD 16 章）: 名前・効果・数値・種族ごとの習得候補。スキルを足すときは SKILLS に 1 件、覚えさせる種族の LEARNSETS に 1 行足す。

/**
 * @typedef {"strike" | "ranged" | "area" | "heal" | "buff" | "status" | "partyHeal" | "summon" | "daunt"} SkillKind
 * partyHeal・summon・daunt は主人公専用（GD 21 章。使い方は core/hero-skills.js）
 * @typedef {"sleep" | "poison" | "bind"} Ailment 眠り（動けない。攻撃を受けると起きる）・毒（毎ターン HP が減る）・足止め（動けないが攻撃はできる）
 * @typedef {object} Skill
 * @property {string} id
 * @property {string} name
 * @property {SkillKind} kind strike 隣の敵 / ranged 直線 2〜range マス先の敵（味方越しにも届く）/ area 周囲 8 マスの敵すべて / heal 自分か range 以内の味方 / buff 自分と range 以内の味方 / status range 以内の見えている敵 /
 *   partyHeal 自分と仲間全員を回復 / summon range より離れた仲間をそばへ呼ぶ / daunt range 以内の見えている敵すべてを状態異常に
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
  { id: "mochislam", name: "もち落とし", kind: "strike", power: 1.5, cooldown: 3, desc: "隣の敵へ重たい体を落とす（攻撃 ×1.5）。ワカレモチ専用" },
  { id: "toll", name: "しばり鐘", kind: "status", ail: "bind", range: 3, turns: 2, cooldown: 6, desc: "3 マス以内の敵を鐘の音で 2 ターン足止めする。ヨビガネ専用" },
  { id: "shadebolt", name: "影の矢", kind: "ranged", power: 1.0, range: 4, cooldown: 2, desc: "まっすぐ 4 マス先までの敵を射る（攻撃 ×1.0）。ユラギ専用" },
  { id: "needle", name: "飛び針", kind: "ranged", power: 0.9, range: 3, cooldown: 3, desc: "まっすぐ 3 マス先までの敵を撃つ（攻撃 ×0.9）。味方越しにも届く" },
  { id: "sparks", name: "火の粉まき", kind: "ranged", power: 1.2, range: 2, cooldown: 4, desc: "まっすぐ 2 マス先の敵に熱い粉を浴びせる（攻撃 ×1.2）。味方越しにも届く" },
  { id: "whirl", name: "つむじ払い", kind: "area", power: 0.8, cooldown: 5, desc: "周りの敵すべてを払う（攻撃 ×0.8）" },
  { id: "soothe", name: "いやしの息", kind: "heal", power: 0.35, range: 2, cooldown: 6, desc: "自分か 2 マス以内の味方の HP を最大の 35% 回復" },
  { id: "rally", name: "たけり声", kind: "buff", buff: { atk: 1.3, def: 1 }, range: 2, turns: 5, cooldown: 9, desc: "自分と 2 マス以内の味方の攻撃を 5 ターン 1.3 倍" },
  { id: "shell", name: "甲羅がため", kind: "buff", buff: { atk: 1, def: 1.5 }, range: 0, turns: 5, cooldown: 8, desc: "自分の防御を 5 ターン 1.5 倍" },
  { id: "drowse", name: "まどろみ粉", kind: "status", ail: "sleep", range: 2, turns: 3, cooldown: 7, desc: "2 マス以内の敵を 3 ターン眠らせる（攻撃を受けると起きる）" },
  { id: "venom", name: "にじみ毒", kind: "status", ail: "poison", range: 1, turns: 5, cooldown: 5, desc: "隣の敵を 5 ターン毒にする（毎ターン HP が減る。HP 1 で止まる）" },
  { id: "vines", name: "つる縛り", kind: "status", ail: "bind", range: 2, turns: 3, cooldown: 6, desc: "2 マス以内の敵の足を 3 ターン止める（攻撃はできる）" },
  { id: "glintshot", name: "きらめき撃ち", kind: "ranged", power: 0.8, range: 4, cooldown: 1, desc: "まっすぐ 4 マス先までの敵へ光を放つ（攻撃 ×0.8）。味方越しにも届く" },
  { id: "icicle", name: "つらら飛ばし", kind: "ranged", power: 1.0, range: 3, cooldown: 2, desc: "まっすぐ 3 マス先までの敵へつららを飛ばす（攻撃 ×1.0）。味方越しにも届く" },
  { id: "frostfang", name: "しもがみ", kind: "status", ail: "bind", range: 1, turns: 2, cooldown: 5, desc: "隣の敵にかみつき、冷たさで 2 ターン足を止める（攻撃はできる）" },
  { id: "thornshot", name: "棘の実とばし", kind: "ranged", power: 0.9, range: 3, cooldown: 1, desc: "まっすぐ 3 マス先までの敵へ棘の実を飛ばす（攻撃 ×0.9）。味方越しにも届く" },
  // 主人公専用（GD 21 章）
  { id: "kinship", name: "絆の灯", kind: "partyHeal", power: 0.2, cooldown: 12, desc: "自分と仲間全員の HP を最大の 20% 回復" },
  { id: "beckon", name: "呼び寄せの合図", kind: "summon", range: 2, cooldown: 8, desc: "2 マスより離れた仲間を、すぐそばへ呼び寄せる" },
  { id: "glare", name: "にらみ据え", kind: "daunt", ail: "sleep", range: 1, turns: 2, cooldown: 7, desc: "周りの敵すべてを 2 ターンひるませる（動けない。攻撃を受けると我に返る）" },
]).map((s) => Object.freeze(s)));

/** 種族ごとの習得候補（覚えられる Lv）。fixed は出現時に必ず持つスキル（ボス） */
export const LEARNSETS = Object.freeze(/** @type {Record<string, { learn: readonly { id: string, level: number }[], fixed?: readonly string[] }>} */ ({
  mokori: { learn: [{ id: "whirl", level: 3 }, { id: "soothe", level: 5 }, { id: "rally", level: 8 }] },
  tsunousa: { learn: [{ id: "needle", level: 2 }, { id: "rockbreak", level: 4 }, { id: "rally", level: 7 }] },
  karatoge: { learn: [{ id: "shell", level: 2 }, { id: "rockbreak", level: 4 }, { id: "vines", level: 7 }] },
  hibachi: { learn: [{ id: "sparks", level: 3 }, { id: "venom", level: 4 }, { id: "drowse", level: 6 }] },
  tsuchikure: { learn: [{ id: "shell", level: 3 }, { id: "vines", level: 5 }, { id: "rockbreak", level: 7 }, { id: "whirl", level: 9 }] },
  kazekiri: { learn: [{ id: "needle", level: 4 }, { id: "whirl", level: 6 }, { id: "sparks", level: 8 }] },
  nemuritake: { learn: [{ id: "drowse", level: 1 }, { id: "soothe", level: 4 }, { id: "venom", level: 6 }] },
  potari: { learn: [{ id: "needle", level: 1 }, { id: "soothe", level: 5 }] },
  kaimoguri: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 4 }, { id: "vines", level: 6 }] },
  kirabane: { learn: [{ id: "glintshot", level: 1 }, { id: "drowse", level: 5 }, { id: "rally", level: 7 }] },
  yakeiwa: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 3 }, { id: "sparks", level: 6 }] },
  hitodamari: { learn: [{ id: "sparks", level: 1 }, { id: "drowse", level: 5 }, { id: "venom", level: 7 }] },
  hyougaeru: { learn: [{ id: "icicle", level: 1 }, { id: "vines", level: 4 }, { id: "soothe", level: 7 }] },
  shimonoke: { learn: [{ id: "frostfang", level: 1 }, { id: "rockbreak", level: 4 }, { id: "rally", level: 7 }] },
  karayoroi: { learn: [{ id: "shell", level: 1 }, { id: "rockbreak", level: 3 }, { id: "whirl", level: 6 }] },
  yorubasa: { learn: [{ id: "needle", level: 2 }, { id: "venom", level: 5 }] },
  tsutamaki: { learn: [{ id: "vines", level: 1 }, { id: "venom", level: 4 }, { id: "soothe", level: 6 }] },
  togemi: { learn: [{ id: "thornshot", level: 1 }, { id: "venom", level: 4 }, { id: "shell", level: 6 }] },
  kageboushi: { learn: [{ id: "rockbreak", level: 1 }, { id: "drowse", level: 4 }, { id: "whirl", level: 6 }] },
  yukifukuro: { learn: [{ id: "needle", level: 1 }, { id: "drowse", level: 4 }, { id: "soothe", level: 6 }] },
  ooguro: { learn: [], fixed: ["rockbreak", "whirl", "shell"] },
  nagihara: { learn: [], fixed: ["whirl", "rally"] },
  mayunonushi: { learn: [], fixed: ["shell", "drowse"] },
  mayunonushi2: { learn: [], fixed: ["rockbreak", "sparks", "whirl"] },
  sumikui: { learn: [], fixed: ["venom", "rockbreak"] },
  wakaremochi: { learn: [], fixed: ["mochislam"] },
  yobigane: { learn: [], fixed: ["toll"] },
  yuragi: { learn: [], fixed: ["shadebolt"] },
}));

/**
 * スキルの決まり（敵と仲間）: max 持てる数、learnChance レベルが 1 上がるごとに覚える確率（P17 で 0.4 → 0.8）、minAtSpawn 出現したときに最低限持つ数、healBelow AI が回復を使う HP の割合、
 * poison 毒の 1 ターンの減り（最大 HP × ratio、最低 min。HP 1 で止まる）
 */
export const SKILL_RULES = Object.freeze({ max: 4, learnChance: 0.8, minAtSpawn: 1, healBelow: 0.5, poison: Object.freeze({ ratio: 0.06, min: 1 }) });

/**
 * 主人公のスキル（GD 21 章）: max 持てる数、learn はレベルアップのたびに 1 つ選ぶ候補（覚えられる Lv）。
 * 方向が要るのは strike・ranged・status（盤面のクリックか移動キーで向きを決める）
 */
export const HERO_SKILLS = Object.freeze({
  max: 6,
  learn: Object.freeze([
    { id: "rockbreak", level: 2 }, { id: "needle", level: 2 }, { id: "shell", level: 3 }, { id: "whirl", level: 3 },
    { id: "glare", level: 4 }, { id: "kinship", level: 4 }, { id: "rally", level: 5 }, { id: "sparks", level: 5 },
    { id: "beckon", level: 6 }, { id: "soothe", level: 6 }, { id: "vines", level: 7 },
  ].map((c) => Object.freeze(c))),
  aimed: Object.freeze(/** @type {SkillKind[]} */ (["strike", "ranged", "status"])),
});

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
