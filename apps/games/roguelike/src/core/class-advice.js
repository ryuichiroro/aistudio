// おすすめのクラス（GD 232 章）: 個体値・技・特性から 3 つのクラスの点を出し、1 つ・2 つ・バランス型に分ける。
import { CLASSES } from "../data/classes.js";
import { CLASS_ADVICE as RULES, EFFECT_POINTS, STAT_POINTS, STYLE_POINTS, TALENT_POINTS } from "../data/class-advice.js";
import { BOSS_ALLY_SPECIES } from "../data/boss-allies.js";
import { SPECIES, speciesById } from "../data/monsters.js";
import { LEARNSETS, skillById } from "../data/skills.js";
import { baseOf } from "./fuse.js";
import { computeStats, uniformIvs } from "./stats.js";

/** @typedef {import("../data/classes.js").ClassId} ClassId */
/** @typedef {import("../data/class-advice.js").Points} Points */
/** @typedef {import("../data/class-advice.js").ReasonId} ReasonId */
/** @typedef {import("../data/class-advice.js").SkillEffect} SkillEffect */
/** @typedef {"hp" | "atk" | "def" | "spd"} AdviceStat */
/** 点の内訳 1 つ @typedef {{ reason: ReasonId, points: Points, rate: number }} Part */
/**
 * @typedef {object} ClassAdvice
 * @property {ClassId[]} classes おすすめのクラス（点の高い順に 1 つか 2 つ。バランス型は空）
 * @property {boolean} balanced バランス型か
 * @property {ClassId} best いちばん点の高いクラス（バランス型でも 1 つに決まる）
 * @property {ReasonId[]} reasons 理由（点に効いた順。2 つのクラスなら 1 つずつ）
 */

const STATS = /** @type {readonly AdviceStat[]} */ (Object.keys(STAT_POINTS));
const TALENT_REASON = /** @type {const} */ ({ tank: "talentTank", attacker: "talentAttacker", support: "talentSupport" });

/** 決まった Lv での能力の対数（装備・クラス・一時的な強化は入れない） @param {import("../data/monsters.js").Species} species @param {Readonly<import("./stats.js").Stats>} ivs */
function logStats(species, ivs) {
  const stats = computeStats(species, ivs, RULES.level);
  return STATS.map((k) => Math.log(stats[k] * (k === "hp" ? species.finalHpRate ?? 1 : 1)));
}

/** 全種の平均と標準偏差（能力ごと） */
const NORMS = (() => {
  const all = [...SPECIES, ...BOSS_ALLY_SPECIES].map((s) => logStats(s, uniformIvs(RULES.iv)));
  return STATS.map((_, i) => {
    const mean = all.reduce((sum, row) => sum + row[i], 0) / all.length;
    return { mean, sd: Math.sqrt(all.reduce((sum, row) => sum + (row[i] - mean) ** 2, 0) / all.length) };
  });
})();

/**
 * 技の効果の分け方。種類の名前だけでなく、自分だけに効くか・何を上げるかまで見る。
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @returns {SkillEffect[]}
 */
export function skillEffects(skill) {
  switch (skill.kind) {
    case "strike": case "ranged": case "area": return ["attack", ...(skill.pull ? /** @type {const} */ (["pull"]) : []), ...(skill.drain ? /** @type {const} */ (["drain"]) : [])];
    case "heal": case "cure": case "partyHeal": return ["heal"];
    case "hex": return ["weaken"];
    case "buff": return [(skill.buff?.atk ?? 1) > 1 ? "cheer" : skill.range ? "guardParty" : "guardSelf"];
    case "status": case "daunt": return ["ail", ...(skill.ail === "bind" ? /** @type {const} */ (["bind"]) : [])];
    default: return ["move"]; // summon・dash・swap・incite（主人公専用）
  }
}

/** 点の内訳を全部並べる @param {Pick<import("./monster.js").Ally, "species" | "ivs" | "skills">} ally @returns {Part[]} */
function partsOf(ally) {
  const species = speciesById(ally.species);
  const z = logStats(species, ally.ivs).map((v, i) => (v - NORMS[i].mean) / NORMS[i].sd);
  const middle = z.reduce((a, b) => a + b, 0) / z.length;
  /** @type {Part[]} */
  const parts = STATS.map((k, i) => ({ reason: z[i] >= 0 ? k : /** @type {const} */ (`${k}Lean`), points: STAT_POINTS[k], rate: z[i] - middle }));
  const owned = new Set(ally.skills.map((s) => s.id));
  const learnable = (LEARNSETS[ally.species]?.learn ?? []).map((c) => c.id).filter((id) => !owned.has(id));
  const skills = [...[...owned].map((id) => ({ id, weight: RULES.owned })), ...learnable.map((id) => ({ id, weight: RULES.learnable }))];
  const total = skills.reduce((sum, s) => sum + s.weight, 0) + RULES.skillPad;
  for (const { id, weight } of skills) {
    for (const reason of skillEffects(skillById(id))) parts.push({ reason, points: EFFECT_POINTS[reason], rate: (weight / total) * RULES.skillScale });
  }
  const talent = species.talent && TALENT_POINTS[species.talent];
  if (talent) for (const id of /** @type {ClassId[]} */ (Object.keys(talent))) parts.push({ reason: TALENT_REASON[id], points: talent, rate: 1 });
  if (species.style && STYLE_POINTS[species.style]) parts.push({ reason: "style", points: STYLE_POINTS[species.style], rate: 1 });
  return parts;
}

/** そのクラスの点に効いた理由（効いた順。同じ理由は足し、2 つ目からは効きの小さいものを除く） @param {Part[]} parts @param {ClassId} id @returns {ReasonId[]} */
function reasonsFor(parts, id) {
  /** @type {Map<ReasonId, number>} */
  const sums = new Map();
  for (const { reason, points, rate } of parts) sums.set(reason, (sums.get(reason) ?? 0) + (points[id] ?? 0) * rate);
  return [...sums].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).filter(([, value], i) => i === 0 || value >= RULES.reasonMin).map(([reason]) => reason);
}

/**
 * その個体におすすめのクラス。個体値・持っている技・種族の習得候補・特性だけで決まり、Lv・装備・今のクラス・一時的な強化では変わらない。
 * 技は渡したものをそのまま見る（申し出の個体は、先に trimSkills で外してから渡す）。
 * @param {Pick<import("./monster.js").Ally, "species" | "ivs" | "skills">} ally
 * @returns {ClassAdvice}
 */
export function classAdvice(ally) {
  const parts = partsOf(ally);
  const ranked = CLASSES.map(({ id }) => ({ id, score: parts.reduce((sum, p) => sum + (p.points[id] ?? 0) * p.rate, 0) })).sort((a, b) => b.score - a.score);
  const [first, second, third] = ranked;
  const best = first.id;
  if (first.score - third.score < RULES.balanced) return { classes: [], balanced: true, best, reasons: ["balanced"] };
  if (first.score - second.score >= RULES.pair) return { classes: [best], balanced: false, best, reasons: reasonsFor(parts, best).slice(0, RULES.reasons) };
  const [a, b] = [reasonsFor(parts, first.id), reasonsFor(parts, second.id)];
  const reasons = [...a.slice(0, 1), ...b.filter((r) => r !== a[0]).slice(0, 1)];
  return { classes: [first.id, second.id], balanced: false, best, reasons };
}

/**
 * 「素材にする仲間を選ぶ」画面に出す、申し出の個体のおすすめ。加わるときに外れる技は外して考えるので、合成で何も受け継がなければクラスを選ぶ画面と同じになる。
 * @param {import("./reduce.js").GameState} state
 * @returns {ClassAdvice | null} 申し出がないときと、クラスのロック中は null
 */
export function offerAdvice(state) {
  const fresh = state.classLocked ? null : baseOf(state, "offer");
  return fresh && classAdvice(fresh);
}
