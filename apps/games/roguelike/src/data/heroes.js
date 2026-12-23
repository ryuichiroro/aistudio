// 主人公ごとの戦い方（GD 249 章）: 特性・専用技・弱点・合う最初の技・演出を、主人公ごとに 1 つにまとめる。数値は仮で、HERO4D で決め直す。
// core と ui は主人公の id を見比べず、ここにある項目（assist・swap・farSkill・attack・stepIn・slash・wind）があるかだけを見る。1 人足すときは HERO_KITS に 1 件書く。
import { COLOR } from "@kit/styles";

/** @typedef {import("./hero-look.js").HeroId} HeroId */
/** 斬撃の軌跡: 外と芯の色、長さと太さ（マス）、時間（ミリ秒）。wide は届く仲間が最多のときの太さの倍率、glow はそのときの光の濃さ @typedef {Readonly<{ rim: string, core: string, length: number, width: number, duration: number, wide: number, glow: number }>} Slash */
/** 入れ替わりの風: 外と芯の筋の色と葉の色、筋の数・葉の数、広がり（マス）、回る量（周）、時間（ミリ秒） @typedef {Readonly<{ rim: string, core: string, leaf: string, streaks: number, leaves: number, radius: number, spin: number, duration: number }>} Wind */
/**
 * 主人公 1 人の戦い方。brief は選ぶ画面とステータスに出す短い 1 行、text は押すと読める全文。
 * @typedef {object} HeroKit
 * @property {{ name: string, brief: string, text: string, assist?: Readonly<{ rate: number, max: number }>, swap?: Readonly<{ heal: number, power: number, every: number }> }} trait 特性。swap は、敵が見えている間に入れ替わった仲間の回復（最大 HP の割合）、次の攻撃のダメージへ足す割合、同じ仲間にまた働くまでのターン数。assist は、当てる敵に攻撃が届く仲間 1 体ごとに、ダメージへ足す割合と、数える数の上限
 * @property {{ brief: string, text: string, farSkill?: Readonly<{ from: number, rate: number }>, attack?: Readonly<{ rate: number }> }} weak 弱点（生きている仲間がいる間だけ）。farSkill は、from マス以上離れた敵に当てた技のダメージの倍率、attack は通常の攻撃と攻撃の技のダメージの倍率
 * @property {Readonly<import("./skills.js").Skill>} skill 専用技。最初から覚えていて、忘れられず、候補にも出ない
 * @property {string} brief 専用技の短い 1 行
 * @property {import("./skill-fx.js").Element} element 専用技の属性（演出と音）
 * @property {Slash} [slash] 専用技の斬撃の軌跡
 * @property {Wind} [wind] 入れ替わりの風
 * @property {readonly string[]} first 合う最初の技。3 択に必ず 1 つ入る
 */

const ASSIST = Object.freeze({ rate: 0.1, max: 3 });
const FAR_SKILL = Object.freeze({ from: 2, rate: 0.85 });
const STEP_SLASH = Object.freeze(/** @type {import("./skills.js").Skill} */ ({
  id: "stepslash", name: "踏み込み斬り", kind: "strike", power: 1.3, cooldown: 5, stepIn: 2, heroOnly: true,
  desc: "まっすぐ 2 マス以内の敵へ、手前のマスまで詰めて斬る（攻撃 ×1.3）。隣の敵ならその場で斬る。間に壁や駒があると使えず、足止め中は隣の敵にだけ使える",
}));
const SWAP = Object.freeze({ heal: 0.1, power: 0.25, every: 4 });
const OWN_ATTACK = Object.freeze({ rate: 0.9 });
const TAILWIND = Object.freeze(/** @type {import("./skills.js").Skill} */ ({
  id: "tailwind", name: "追い風", kind: "swap", range: 3, alone: 2, cooldown: 6, heroOnly: true,
  desc: "3 マス以内の仲間 1 体と場所を入れ替える。間の壁や駒は問わず、足止め中でも使える。仲間が 1 体もいないときは、選んだ向きへ 2 マスまで移動する",
}));
const percent = (/** @type {number} */ n) => Math.round(n * 100);

/** 主人公の id → 戦い方。ない主人公は、今までどおりの性能 @type {Readonly<Partial<Record<HeroId, Readonly<HeroKit>>>>} */
export const HERO_KITS = Object.freeze({
  A: Object.freeze({
    trait: Object.freeze({
      name: "斬り込み", assist: ASSIST,
      brief: `攻撃が届く仲間 1 体ごとに、ダメージ +${percent(ASSIST.rate)}%`,
      text: `通常の攻撃と攻撃の技のダメージが、その敵に攻撃の届く仲間 1 体ごとに ${percent(ASSIST.rate)}% 増える（${ASSIST.max} 体まで）。隣にいる仲間と、味方越しに援護できる仲間を数える。眠っている仲間と、作戦が「ついてきて」の仲間は数えない`,
    }),
    weak: Object.freeze({
      farSkill: FAR_SKILL,
      brief: `離れた敵への技のダメージ −${percent(1 - FAR_SKILL.rate)}%`,
      text: `${FAR_SKILL.from} マス以上離れた敵に当てた技のダメージが ${percent(1 - FAR_SKILL.rate)}% 減る。踏み込み斬りは減らない。仲間が 1 体もいない間は、この弱点は働かない`,
    }),
    skill: STEP_SLASH,
    brief: `${STEP_SLASH.stepIn} マス先の敵へ踏み込んで斬る`,
    element: "blade",
    slash: Object.freeze({ rim: COLOR.cold, core: COLOR.white, length: 1.5, width: 0.13, duration: 260, wide: 2.1, glow: 0.5 }),
    first: Object.freeze(["rockbreak", "venomstab"]),
  }),
  B: Object.freeze({
    trait: Object.freeze({
      name: "風の交代", swap: SWAP,
      brief: `入れ替わった仲間を回復し、次の攻撃 +${percent(SWAP.power)}%`,
      text: `敵が見えている間に仲間と入れ替わると、その仲間の HP が最大の ${percent(SWAP.heal)}% 回復し、次の攻撃 1 回のダメージが ${percent(SWAP.power)}% 増える（外れても使い切る）。同じ仲間には ${SWAP.every} ターンに 1 回。入れ替わって敵から下がっても、仲間は撤退しない`,
    }),
    weak: Object.freeze({
      attack: OWN_ATTACK,
      brief: `自分の攻撃のダメージ −${percent(1 - OWN_ATTACK.rate)}%`,
      text: `自分の通常の攻撃と攻撃の技のダメージが ${percent(1 - OWN_ATTACK.rate)}% 減る。仲間が 1 体もいない間は、この弱点は働かない`,
    }),
    skill: TAILWIND,
    brief: `${TAILWIND.range} マス以内の仲間と場所を入れ替える`,
    element: "wind",
    wind: Object.freeze({ rim: COLOR.success, core: COLOR.white, leaf: COLOR.accent, streaks: 3, leaves: 8, radius: 0.55, spin: 0.9, duration: 520 }),
    first: Object.freeze(["windblade", "frostlance"]),
  }),
});

/** @type {readonly Readonly<HeroKit>[]} */
const KITS = Object.freeze(Object.values(HERO_KITS));

/** 専用技の一覧（skills.js が SKILLS に入れる） */
export const HERO_ONLY_SKILLS = Object.freeze(KITS.map((k) => k.skill));
/** 専用技の id → 属性・短い文 */
export const HERO_ONLY_ELEMENTS = Object.freeze(Object.fromEntries(KITS.map((k) => [k.skill.id, k.element])));
export const HERO_ONLY_BRIEFS = Object.freeze(Object.fromEntries(KITS.map((k) => [k.skill.id, k.brief])));

/** 主人公の戦い方。id がないか、まだ戦い方のない主人公なら null @param {HeroId} [id] @returns {Readonly<HeroKit> | null} */
export const heroKit = (id) => (id && HERO_KITS[id]) || null;

/** 技の斬撃の軌跡（なければ null） @param {string} [skill] @returns {{ slash: Slash, most: number } | null} most は太く光らせる、届く仲間の数 */
export function slashOf(skill) {
  const kit = KITS.find((k) => k.skill.id === skill);
  return kit?.slash ? { slash: kit.slash, most: kit.trait.assist?.max ?? Infinity } : null;
}

/** 選ぶ画面とステータスの文言 */
export const HERO_KIT_TEXT = Object.freeze({
  pick: "主人公を選ぶ",
  ok: "この主人公で進む{（Enter）}",
  about: "この冒険の間は変えられない",
  /** @param {number} index @param {string} name */
  option: (index, name) => `{${index + 1}. }${name}`,
  section: "主人公の戦い方",
  more: "＋", less: "−",
  trait: "特性", skill: "専用技", weak: "弱点",
  /** 入れ替わりの特性が働いたときのログ @param {string} trait @param {string} name 仲間 @param {number} amount 回復した量 @param {number} power */
  swapped: (trait, name, amount, power) => `${name}に${trait}。${amount > 0 ? `HP +${amount}、` : ""}次の攻撃 +${percent(power)}%。`,
  /** 位置を替える専用技が使えない理由 @param {string} skill @param {number} range */
  swapFar: (skill, range) => `${range} マス以内に仲間がいないので、${skill}は使えない。`,
  /** 専用技の全文 @param {Readonly<import("./skills.js").Skill>} skill */
  skillText: (skill) => `${skill.desc}。待ち ${skill.cooldown} ターン。はじめから覚えていて、忘れられない`,
});
