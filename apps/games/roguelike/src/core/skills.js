// スキルの習得・状態異常と能力アップの時間（GD 16 章）。使う判断と効果は skill-ai.js。
import { LEARNSETS, SKILL_RULES, skillById } from "../data/skills.js";
import { MESSAGES } from "../data/messages.js";
import { POISON_TEXT } from "../data/effects.js";
import { tickBuff } from "./buffs.js";
import { centerOf } from "./body.js";
import { heroName } from "./hero-name.js";
import { canSee, sightLimit } from "./vision.js";
import { aimable } from "./midboss-guard.js";
import { isStrongFoe, monsterName } from "./monster.js";
import { pushEvent, pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ id: string, cd: number }} SkillSlot cd は再び使えるまでの残りターン（0 なら使える） */
/** @typedef {{ sleep: number, poison: number, bind: number, enchant?: number, haze?: number }} Ailments 状態異常の残りターン（0 なら無し。魅了とかすみは、かかっている間だけ。GD 83 章） */
/** @typedef {{ atk: number, def: number, turns: number, parts?: Buff[] }} Buff 能力アップ・ダウン（重ねた倍率と、いちばん長い残りターン）。2 つ以上重なっていれば parts に 1 回ずつ（GD 63 章） */
/** @typedef {{ who: "player" | number, skill: string }} SkillOffer 枠が埋まった主人公（6 つ）か仲間（id、4 つ）が新しいスキルを覚えようとしている（返事待ち） */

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
 * それでも minAtSpawn に足りなければ、候補のうち覚えられる Lv がいちばん低いものから足す（GD 21.2: Lv1 でも最低 1 つ）。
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
  while (skills.length < SKILL_RULES.minAtSpawn) {
    const rest = (LEARNSETS[species]?.learn ?? []).filter((c) => !skills.some((k) => k.id === c.id));
    if (rest.length === 0) break;
    const lowest = Math.min(...rest.map((c) => c.level));
    skills.push({ id: rng.pick(rest.filter((c) => c.level === lowest)).id, cd: 0 });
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
 * @returns {string | null} その場で覚えたスキルの id（覚えなかった・返事待ちなら null）
 */
export function allyLearn(draft, rng, ally, level, name) {
  const id = rollLearn(rng, ally.species, level, ally.skills);
  if (!id) return null;
  if (ally.skills.length < SKILL_RULES.max) {
    ally.skills.push({ id, cd: 0 });
    pushLog(draft, MESSAGES.learned(name, skillById(id).name));
    return id;
  }
  if (draft.skillOffer) return null;
  draft.skillOffer = { who: ally.id, skill: id };
  pushLog(draft, MESSAGES.learnFull(name, skillById(id).name));
  return null;
}

/**
 * 覚えようとしている者（主人公か仲間）。いなければ null。
 * @param {GameState} state
 * @param {SkillOffer} offer
 * @returns {{ skills: SkillSlot[] } | null}
 */
export function learnerOf(state, offer) {
  if (offer.who === "player") return state.player;
  return state.allies.find((a) => a.id === offer.who) ?? null;
}

/**
 * 覚えるときの返事: forget 番目を忘れて覚える。null なら覚えない。ターンは使わない。draft を書き換える。
 * @param {GameState} draft
 * @param {number | null} forget
 */
export function answerLearn(draft, forget) {
  const offer = draft.skillOffer;
  draft.skillOffer = null;
  const unit = offer && learnerOf(draft, offer);
  if (!offer || !unit) return;
  const name = (/** @type {(id: string) => string} */ (id) => skillById(id).name);
  if (forget === null || !unit.skills[forget]) { pushLog(draft, MESSAGES.learnSkipped(name(offer.skill))); return; }
  pushLog(draft, MESSAGES.learnReplaced(name(unit.skills[forget].id), name(offer.skill)));
  unit.skills[forget] = { id: offer.skill, cd: 0 };
}

/**
 * 1 ターンの終わりの時間の経過: クールタイム −1、能力アップの残りターン −1、毒の減り（HP 1 で止まる）と残りターン −1、足止め・魅了・かすみの残りターン −1。
 * 眠りは本人の手番で減らす。毒の減りは、見えている者の分だけ出来事とログ（1 ターンに 1 行）に残す（GD 121 章）。
 * @param {GameState} draft
 * @param {(unit: import("./reduce.js").Player | import("./monster.js").Ally | import("./monster.js").Monster) => number} maxHpOf 最大 HP
 */
export function tickStatus(draft, maxHpOf) {
  /** @type {string[]} */
  const venoms = [];
  for (const u of [draft.player, ...draft.allies, ...draft.monsters]) {
    if ("skills" in u) for (const s of u.skills) if (s.cd > 0) s.cd -= 1;
    if (u.buff) u.buff = tickBuff(u.buff);
    if (u.ail.poison > 0) {
      const loss = Math.min(u.hp - 1, poisonLoss(draft, u, maxHpOf(u)));
      u.hp -= loss;
      u.ail.poison -= 1;
      const foe = draft.monsters.find((m) => m === u);
      if (loss > 0 && (!foe || (aimable(foe) && canSee(draft.map, draft.player, foe, sightLimit(draft))))) {
        pushEvent(draft, { kind: "venom", at: centerOf(u), unit: "species" in u ? u.id : "player", amount: loss });
        venoms.push(POISON_TEXT.part("species" in u ? monsterName(u) : heroName(draft), loss, u.ail.poison));
      }
    }
    if (u.ail.bind > 0) u.ail.bind -= 1;
    for (const k of /** @type {const} */ (["enchant", "haze"])) {
      const left = (u.ail[k] ?? 0) - 1;
      if (left > 0) u.ail[k] = left;
      else delete u.ail[k];
    }
  }
  if (venoms.length > 0) pushLog(draft, POISON_TEXT.log(venoms));
}

/**
 * 毒の 1 ターンのダメージ（HP 1 で止まる前の量。GD 118 章）。
 * @param {GameState} state
 * @param {import("./reduce.js").Player | import("./monster.js").Ally | import("./monster.js").Monster} unit
 * @param {number} maxHp
 * @returns {number}
 */
export function poisonLoss(state, unit, maxHp) {
  const { foe, party, strong, min } = SKILL_RULES.poison;
  const enemy = state.monsters.find((m) => m === unit);
  return Math.max(min, Math.round(maxHp * (!enemy ? party : isStrongFoe(enemy) ? strong : foe)));
}
