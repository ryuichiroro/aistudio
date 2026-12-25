// 主人公の技とパッシブの相性（GD 165 章）: ダメージの倍率、ぶつけ・毒の広がり・技つなぎ・決め技のあとの待ち、候補の重み。数値と組み合わせは data/hero-synergy.js。
import { HERO_SYNERGY, PASSIVE_SYNERGY, STACKING_PASSIVES, SYNERGY_RULES, SYNERGY_TEXT } from "../data/hero-synergy.js";
import { passiveById } from "../data/passives.js";
import { skillById } from "../data/skills.js";
import { damageEnemy } from "./actions.js";
import { centerOf, distance } from "./body.js";
import { buffParts } from "./buffs.js";
import { rollDamage } from "./combat.js";
import { openingFor } from "./combo.js";
import { monsterPower, passiveAmount, playerPower } from "./effective.js";
import { wardsAilments } from "./gear-effects.js";
import { pushEvent, pushLog } from "./log.js";
import { aimable } from "./midboss-guard.js";
import { kindleNear } from "./kindle.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";
import { addAilment, burnStage, isAiling } from "./skills.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {Readonly<import("../data/skills.js").Skill>} Skill */
/** @typedef {import("../data/hero-synergy.js").Tag} Tag */

/** @typedef {{ id: string, turn: number, fervor?: boolean, surge?: number }} Flow 最後に使った技とそのターン、fervor 回復の技のあとで次の攻撃の技が強い、surge 使っている最中の技に掛かる倍率（使い終わると消す） */

/** ダメージを与える技か @param {Skill} skill */
export const attacks = (skill) => ["strike", "ranged", "area"].includes(skill.kind);
/** 防御が上がっているか @param {Player} p */
const guarded = (p) => buffParts(p.buff).some((b) => b.def > 1);
/** 敵の状態異常の種類の数 @param {Monster} m */
const ailCount = (m) => [m.ail.poison, m.ail.bind, m.ail.sleep, m.ail.haze ?? 0, m.ail.enchant ?? 0, m.ail.burn ?? 0].filter((n) => n > 0).length;

/**
 * 主人公の技が、今の敵 m に相性の条件を満たして足される割合（満たさなければ 0）。
 * @param {GameState} state
 * @param {Monster} m
 * @param {Skill} skill
 * @returns {number}
 */
function matchBonus(state, m, skill) {
  const s = HERO_SYNERGY[skill.id];
  const rate = s?.rate ?? 0;
  switch (s?.when) {
    case "poison": return m.ail.poison > 0 ? rate : 0;
    case "haze": return (m.ail.haze ?? 0) > 0 ? rate : 0;
    case "guard": return guarded(state.player) ? rate : 0;
    case "ails": return rate * Math.min(s.most ?? 1, ailCount(m));
    case "far": return rate * Math.min(s.most ?? 1, Math.max(0, distance(state.player, m) - 1));
    default: return 0;
  }
}

/**
 * 主人公が敵に当てたときの、相性とパッシブ（攻防一体・背水・技つなぎ・癒やしの高ぶり）によるダメージの倍率。主人公以外は 1。ログも出す。
 * @param {GameState} draft
 * @param {object} unit 攻撃した者
 * @param {Monster} m
 * @param {Skill} [skill] 通常の攻撃なら省く
 * @returns {number}
 */
export function synergyRate(draft, unit, m, skill) {
  const p = draft.player;
  if (unit !== p) return 1;
  const stance = 1 + (guarded(p) ? passiveAmount(p, "bastion") : 0) + (p.hp <= playerPower(draft).hp * SYNERGY_RULES.brinkHp ? passiveAmount(p, "brink") : 0);
  if (!skill) return stance;
  const bonus = matchBonus(draft, m, skill);
  const when = HERO_SYNERGY[skill.id]?.when;
  if (bonus > 0 && when === "guard") pushLog(draft, SYNERGY_TEXT.guard(skill.name));
  else if (bonus > 0 && when !== "far") pushLog(draft, SYNERGY_TEXT.ail(unitName(draft, m), skill.name));
  return stance * (1 + bonus) * (p.flow?.surge ?? 1);
}

/**
 * 主人公の吸収の技の、吸収に掛ける倍率（打つ前の敵の状態で決める）。
 * @param {GameState} state
 * @param {object} user
 * @param {{ ail: import("./skills.js").Ailments }} t
 * @param {Skill} skill
 * @returns {number}
 */
export function drainUp(state, user, t, skill) {
  return user === state.player && isAiling(t) ? HERO_SYNERGY[skill.id]?.drainUp ?? 1 : 1;
}

/**
 * 今がねらい目か（技の欄と敵のメニューを光らせる。GD 154 章に足す）: 状態異常の決め技か、相性の条件を満たす技。距離だけのものは数えない。
 * @param {GameState} state
 * @param {Monster} m
 * @param {Skill} skill
 * @returns {"prey" | "pinned" | "synergy" | null}
 */
export function heroOpening(state, m, skill) {
  const combo = openingFor(m, skill);
  if (combo || (!aimable(m) && !m.shade)) return combo; // 影（shade）は除かない: 光らないことで本体が分かってしまうため
  const s = HERO_SYNERGY[skill.id];
  const ready = (s?.when !== "far" && matchBonus(state, m, skill) > 0) || (s?.drainUp !== undefined && isAiling(m)) || (s?.spread !== undefined && m.ail.poison > 0) || (skill.detonate !== undefined && burnStage(m) > 0);
  return ready ? "synergy" : null;
}

/** 技を使う前に決めておくこと @typedef {{ finisher: boolean, poisoned: boolean }} Plan finisher 決め技になるか、poisoned 当てる敵に毒の者がいるか */

/**
 * 主人公が技を使う直前: 技つなぎと癒やしの高ぶりの倍率を surge に入れ、決め技になるかを調べる。
 * @param {GameState} draft
 * @param {Skill} skill
 * @param {readonly object[]} targets
 * @returns {Plan}
 */
export function beforeSkill(draft, skill, targets) {
  const p = draft.player;
  const before = p.flow;
  const linked = before !== undefined && before.id !== skill.id && draft.turn - before.turn <= SYNERGY_RULES.chainTurns;
  p.flow = { id: skill.id, turn: draft.turn, ...(before?.fervor ? { fervor: true } : {}) };
  const foes = draft.monsters.filter((m) => targets.includes(m));
  if (attacks(skill)) {
    p.flow.surge = 1 + (linked ? passiveAmount(p, "chain") : 0) + (p.flow.fervor ? passiveAmount(p, "fervor") : 0);
    delete p.flow.fervor;
  } else if (["heal", "partyHeal"].includes(skill.kind)) p.flow.fervor = true;
  return { finisher: attacks(skill) && foes.some((m) => m.ail.sleep > 0 || heroOpening(draft, m, skill) !== null), poisoned: foes.some((m) => m.ail.poison > 0) };
}

/**
 * 主人公が技を使った直後: 毒を広げ、ほかの技の待ちを縮める（縮まない技は除く。会心の呼吸は、大技の待ちも縮める）。
 * @param {GameState} draft
 * @param {Skill} skill
 * @param {readonly object[]} targets
 * @param {Plan} plan
 */
export function afterSkill(draft, skill, targets, plan) {
  const p = draft.player;
  if (p.flow) delete p.flow.surge;
  const s = HERO_SYNERGY[skill.id];
  const foes = draft.monsters.filter((m) => targets.includes(m));
  if (s?.spread && plan.poisoned && infect(draft, foes, s.spread, skill.id)) pushLog(draft, SYNERGY_TEXT.spread);
  const rhythm = plan.finisher && passiveAmount(p, "rhythm") > 0 ? SYNERGY_RULES.rhythmCut : 0;
  if (p.artCd && skill.id !== p.art) p.artCd = Math.max(0, p.artCd - rhythm);
  const cut = (s?.rush ?? 0) + rhythm;
  if (cut === 0) return;
  for (const slot of p.skills) {
    const other = skillById(slot.id);
    if (other.id !== skill.id && !other.steady && (!s?.rush || attacks(other))) slot.cd = Math.max(0, slot.cd - cut);
  }
}

/** まだ毒でない foes を毒にする（防ぐ敵は除く。中ボス・ボスは短い。かけ続けられないよう、もう毒の敵は延ばさない） @param {GameState} draft @param {readonly Monster[]} foes @param {number} turns @param {string} source @returns {boolean} 1 体でもかかったか */
function infect(draft, foes, turns, source) {
  const hit = foes.filter((m) => aimable(m) && m.ail.poison <= 0 && !wardsAilments(m));
  for (const m of hit) {
    addAilment(m, "poison", isStrongFoe(m) ? Math.min(turns, SYNERGY_RULES.strongTurns) : turns, source);
    pushEvent(draft, { kind: "effect", at: centerOf(m), effect: "poison" });
  }
  return hit.length > 0;
}

/**
 * 毒の連鎖と燃え広がり（パッシブ）: 毒か炎上の敵が、主人公の攻撃か毒・炎上で倒れると、隣の敵へ移る。敵を取り除いたあとに呼ぶ。
 * @param {GameState} draft
 * @param {Monster} m 倒れた敵
 * @param {object} killer
 */
export function plagueSpread(draft, m, killer) {
  if (killer !== draft.player) return;
  if (burnStage(m) > 0 && passiveAmount(draft.player, "wildfire") > 0) kindleNear(draft, m, "wildfire");
  if (m.ail.poison <= 0 || passiveAmount(draft.player, "plague") === 0) return;
  if (infect(draft, draft.monsters.filter((o) => distance(o, m) <= 1), SYNERGY_RULES.plagueTurns, "plague")) pushLog(draft, SYNERGY_TEXT.spread);
}

/**
 * 主人公が押した敵 m が、壁や駒にぶつかった: 足が止まり、壁当て（パッシブ）があればダメージも受ける。
 * @param {GameState} draft
 * @param {Rng} rng 壁当てがあるときだけ進む
 * @param {Monster} m
 * @param {Skill} skill
 */
export function bumpFoe(draft, rng, m, skill) {
  const turns = HERO_SYNERGY[skill.id]?.bump;
  if (!turns || !draft.monsters.includes(m)) return;
  pushEvent(draft, { kind: "crash", at: centerOf(m) });
  if (!wardsAilments(m)) {
    addAilment(m, "bind", turns, skill.id);
    pushLog(draft, SYNERGY_TEXT.bump(unitName(draft, m)));
  }
  const power = passiveAmount(draft.player, "slam");
  if (power === 0) return;
  const damage = rollDamage(rng, playerPower(draft).atk * power, monsterPower(m).def);
  pushLog(draft, SYNERGY_TEXT.slam(unitName(draft, m), damage));
  pushEvent(draft, { kind: "damage", at: centerOf(m), target: m.id, amount: damage });
  damageEnemy(draft, rng, m, damage, draft.player);
}

/** 技かパッシブの印 @param {string} id @returns {{ gives?: readonly Tag[], wants?: readonly Tag[] }} */
const tagsOf = (id) => HERO_SYNERGY[id] ?? PASSIVE_SYNERGY[id] ?? {};

/**
 * 主人公が今持っている技とパッシブのうち、id と好相性のものの名前。
 * @param {Pick<Player, "skills" | "passives">} p
 * @param {string} id 技かパッシブの id
 * @returns {string[]}
 */
export function pairsFor(p, id) {
  const mine = tagsOf(id);
  const fits = (/** @type {string} */ other) => {
    const o = tagsOf(other);
    return other !== id && Boolean(mine.gives?.some((t) => o.wants?.includes(t)) || mine.wants?.some((t) => o.gives?.includes(t)));
  };
  return [...p.skills.filter((s) => fits(s.id)).map((s) => skillById(s.id).name), ...[...new Set(p.passives ?? [])].filter(fits).map((k) => passiveById(k).name)];
}

/**
 * 候補に出る重み: 好相性なら weight、もう持っている重ねるパッシブ（幸運）なら STACKING_PASSIVES の値、ほかは 1。噛み合う技がまだない核のパッシブは 0（出さない）。
 * @param {Pick<Player, "skills" | "passives">} p
 * @param {string} id
 * @returns {number}
 */
export function offerWeight(p, id) {
  if (pairsFor(p, id).length > 0) return SYNERGY_RULES.weight;
  if (p.passives?.includes(id) && STACKING_PASSIVES[id]) return STACKING_PASSIVES[id];
  return PASSIVE_SYNERGY[id]?.core ? 0 : 1;
}
