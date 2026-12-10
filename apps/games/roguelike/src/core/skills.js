// スキルの習得・状態異常と能力アップの時間（GD 16 章）。使う判断と効果は skill-ai.js。
import { LEARNSETS, SKILL_RULES, skillById } from "../data/skills.js";
import { MESSAGES } from "../data/messages.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ id: string, cd: number }} SkillSlot cd は再び使えるまでの残りターン（0 なら使える） */
/** @typedef {{ sleep: number, poison: number, bind: number }} Ailments 状態異常の残りターン（0 なら無し） */
/** @typedef {{ atk: number, def: number, turns: number }} Buff 能力アップ（倍率と残りターン） */
/** @typedef {{ allyId: number, skill: string }} SkillOffer 4 つ埋まった仲間が新しいスキルを覚えようとしている（返事待ち） */

/** @returns {Ailments} 状態異常なし */
export function noAilments() {
  return { sleep: 0, poison: 0, bind: 0 };
}

/**
 * レベルが level に上がったときの習得判定。learnChance で、まだ覚えていない level 以下の候補から 1 つ。rng は判定で 1 回、当たれば選ぶので 1 回進む。
 * @param {Rng} rng
 * @param {string} species
 * @param {number} level
 * @param {readonly SkillSlot[]} known
 * @returns {string | null} 覚えるスキルの id
 */
export function rollLearn(rng, species, level, known) {
  if (!rng.chance(SKILL_RULES.learnChance)) return null;
  const candidates = (LEARNSETS[species]?.learn ?? []).filter((c) => c.level <= level && !known.some((k) => k.id === c.id));
  return candidates.length > 0 ? rng.pick(candidates).id : null;
}

/**
 * 出現したときのスキル: Lv1 から level まで 1 つずつ習得判定をしたのと同じ（4 つ埋まっていればランダムに入れ替える）。fixed（ボス）は必ず持つ。
 * @param {Rng} rng
 * @param {string} species
 * @param {number} level
 * @returns {SkillSlot[]}
 */
export function initialSkills(rng, species, level) {
  const fixed = LEARNSETS[species]?.fixed;
  if (fixed) return fixed.map((id) => ({ id, cd: 0 }));
  /** @type {SkillSlot[]} */
  const skills = [];
  for (let l = 1; l <= level; l++) {
    const id = rollLearn(rng, species, l, skills);
    if (!id) continue;
    if (skills.length < SKILL_RULES.max) skills.push({ id, cd: 0 });
    else skills[rng.int(0, SKILL_RULES.max - 1)] = { id, cd: 0 };
  }
  return skills;
}

/**
 * 仲間 ally が level に上がったときの習得。空きがあれば覚え、4 つ埋まっていれば忘れるものを選ぶ返事待ち（skillOffer）にする。
 * 返事待ちがすでにあれば、この回は覚えない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("./monster.js").Ally} ally
 * @param {number} level
 * @param {string} name 表示名
 */
export function allyLearn(draft, rng, ally, level, name) {
  const id = rollLearn(rng, ally.species, level, ally.skills);
  if (!id) return;
  if (ally.skills.length < SKILL_RULES.max) {
    ally.skills.push({ id, cd: 0 });
    pushLog(draft, MESSAGES.learned(name, skillById(id).name));
    return;
  }
  if (draft.skillOffer) return;
  draft.skillOffer = { allyId: ally.id, skill: id };
  pushLog(draft, MESSAGES.learnFull(name, skillById(id).name));
}

/**
 * 覚えるときの返事: forget 番目を忘れて覚える。null なら覚えない。ターンは使わない。draft を書き換える。
 * @param {GameState} draft
 * @param {number | null} forget
 */
export function answerLearn(draft, forget) {
  const offer = draft.skillOffer;
  draft.skillOffer = null;
  const ally = offer && draft.allies.find((a) => a.id === offer.allyId);
  if (!offer || !ally) return;
  const name = (/** @type {(id: string) => string} */ (id) => skillById(id).name);
  if (forget === null || !ally.skills[forget]) { pushLog(draft, MESSAGES.learnSkipped(name(offer.skill))); return; }
  pushLog(draft, MESSAGES.learnReplaced(name(ally.skills[forget].id), name(offer.skill)));
  ally.skills[forget] = { id: offer.skill, cd: 0 };
}

/**
 * 1 ターンの終わりの時間の経過: クールタイム −1、能力アップの残りターン −1、毒の減り（HP 1 で止まる）と残りターン −1、足止めの残りターン −1。
 * 眠りは本人の手番で減らす。
 * @param {GameState} draft
 * @param {(unit: import("./reduce.js").Player | import("./monster.js").Ally | import("./monster.js").Monster) => number} maxHpOf 最大 HP
 */
export function tickStatus(draft, maxHpOf) {
  for (const u of [draft.player, ...draft.allies, ...draft.monsters]) {
    if ("skills" in u) for (const s of u.skills) if (s.cd > 0) s.cd -= 1;
    if (u.buff) u.buff = u.buff.turns > 1 ? { ...u.buff, turns: u.buff.turns - 1 } : null;
    if (u.ail.poison > 0) {
      const loss = Math.max(SKILL_RULES.poison.min, Math.floor(maxHpOf(u) * SKILL_RULES.poison.ratio));
      u.hp = Math.max(1, u.hp - loss);
      u.ail.poison -= 1;
    }
    if (u.ail.bind > 0) u.ail.bind -= 1;
  }
}
