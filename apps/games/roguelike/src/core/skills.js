// スキルの習得・状態異常と能力アップの時間（GD 16 章）。使う判断と効果は skill-ai.js。
import { tickLink } from "./skill-chain.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../data/skills.js";
import { deferLearn, nextAllyPick } from "./ally-class.js";
import { MESSAGES } from "../data/messages.js";
import { BURN } from "../data/burn.js";
import { FUSE, FUSE_TEXT } from "../data/fuse.js";
import { tickBuff } from "./buffs.js";
import { forgetSlots } from "./hero-kit.js";
import { pushLog } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {{ id: string, cd: number, plus?: number }} SkillSlot cd は再び使えるまでの残りターン（0 なら使える）、plus は合成で重ねて強めた段階（GD 176 章） */
/** @typedef {{ sleep: number, poison: number, bind: number, enchant?: number, haze?: number, venoms?: readonly Venom[], burn?: number, burnStage?: number }} Ailments 状態異常の残りターン（poison はいちばん長い毒。毒の技ごとの分は venoms。0 なら無し。魅了とかすみは、かかっている間だけ。GD 83 章。burn は炎上の残りターン、burnStage はその段階。GD 262 章） */
/** @typedef {{ id: string, turns: number }} Venom 毒 1 つ: かけたスキルか装備・アイテムの id と、残りターン（GD 123 章） */
/** @typedef {{ atk: number, def: number, turns: number, parts?: Buff[] }} Buff 能力アップ・ダウン（重ねた倍率と、いちばん長い残りターン）。2 つ以上重なっていれば parts に 1 回ずつ（GD 63 章） */
/** @typedef {{ who: "player" | number, skill: string }} SkillOffer 枠が埋まった主人公（6 つ）か仲間（id、4 つ）が新しいスキルを覚えようとしている（返事待ち） */

/**
 * 状態異常にかかっているか（眠り玉の深い眠り m.sleep は数えない）。
 * @param {{ ail: Ailments }} unit
 * @returns {boolean}
 */
export function isAiling(unit) {
  const a = unit.ail;
  return a.sleep > 0 || a.poison > 0 || a.bind > 0 || (a.enchant ?? 0) > 0 || (a.haze ?? 0) > 0 || (a.burn ?? 0) > 0;
}

/**
 * 枠のスキル。合成で強めてあれば、威力・名前・説明に段階を足したもの（GD 176 章）。
 * @param {SkillSlot} slot
 * @returns {Readonly<import("../data/skills.js").Skill>}
 */
export function slotSkill(slot) {
  const skill = skillById(slot.id);
  if (!slot.plus || skill.power === undefined) return skill;
  return { ...skill, power: skill.power * (1 + FUSE.skillRate * slot.plus), ...(skill.pincer ? { pincer: skill.pincer * (1 + FUSE.skillRate * slot.plus) } : {}), ...(skill.versus ? { versus: { ...skill.versus, power: skill.versus.power * (1 + FUSE.skillRate * slot.plus) } } : {}), name: FUSE_TEXT.skillName(skill.name, slot.plus), desc: FUSE_TEXT.skillDesc(skill.desc, slot.plus) };
}

/** @returns {Ailments} 状態異常なし */
export function noAilments() {
  return { sleep: 0, poison: 0, bind: 0 };
}

/**
 * かかっている毒（技ごとに 1 つ。残りターンの長い順）。前の版の保存にある、技のわからない毒は 1 つと数える。
 * @param {Ailments} ail
 * @returns {readonly Venom[]}
 */
export function venomsOf(ail) {
  if (ail.poison <= 0) return [];
  return ail.venoms && ail.venoms.length > 0 ? ail.venoms : [{ id: "", turns: ail.poison }];
}

/** 炎上の段階（1〜BURN.max。燃えていなければ 0）。描画もこれで読む @param {{ ail: Ailments }} unit @returns {number} */
export function burnStage({ ail }) {
  return (ail.burn ?? 0) > 0 ? Math.min(BURN.max, Math.max(1, ail.burnStage ?? 1)) : 0;
}

/** ails（1 つか、並べたもの）のどれかにかかっているか @param {{ ail: Ailments }} unit @param {import("../data/skills.js").Skill["prey"]} ails @returns {boolean} */
export function hasAnyAil({ ail }, ails) {
  return ails !== undefined && [ails].flat().some((k) => (ail[k] ?? 0) > 0);
}

/**
 * 状態異常にする（短いもので縮めない）。毒は、ちがう技なら SKILL_RULES.poison.max まで重なり、同じ技なら残りターンだけ延びる（GD 123 章）。炎上は、かけるたびに段階が burnUp 上がり、残りは BURN.turns に戻る（turns は使わない。GD 262 章）。防ぐ装備は、呼ぶ側で調べる。
 * @param {{ ail: Ailments }} unit
 * @param {import("../data/skills.js").Ailment} ail
 * @param {number} turns
 * @param {string} source かけたスキルか、装備・アイテムの id
 * @param {number} [burnUp] 炎上で上がる段階
 * @param {number} [burnTurns] 炎上の残りのターン数（省けば BURN.turns。もっと長く残っていれば縮めない）
 */
export function addAilment(unit, ail, turns, source, burnUp = 1, burnTurns = BURN.turns) {
  if (ail === "burn") {
    unit.ail.burnStage = Math.min(BURN.max, burnStage(unit) + burnUp);
    unit.ail.burn = Math.max(unit.ail.burn ?? 0, burnTurns);
    return;
  }
  if (ail === "poison") {
    const before = venomsOf(unit.ail);
    const same = before.find((v) => v.id === source);
    unit.ail.venoms = [...before.filter((v) => v !== same), { id: source, turns: Math.max(same?.turns ?? 0, turns) }].sort((a, b) => b.turns - a.turns).slice(0, SKILL_RULES.poison.max);
  }
  unit.ail[ail] = Math.max(unit.ail[ail] ?? 0, turns);
}

/**
 * source の毒をかける意味があるか（まだその技の毒にかかっておらず、重なる数にも空きがある）。
 * @param {Ailments} ail
 * @param {string} source
 * @returns {boolean}
 */
export function canEnvenom(ail, source) {
  const now = venomsOf(ail);
  return now.length < SKILL_RULES.poison.max && !now.some((v) => v.id === source);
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
 * 仲間の最初の2枠は自動習得。以降は選択を経て、満員なら answerAllyPick で入れ替えを尋ねる。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {import("./monster.js").Ally} ally
 * @param {number} level
 * @param {string} name 表示名
 * @returns {string | null} その場で覚えたスキルの id（覚えなかった・返事待ちなら null）
 */
export function allyLearn(draft, rng, ally, level, name) {
  if (deferLearn(draft, rng, ally, level)) return null;
  const id = rollLearn(rng, ally.species, level, ally.skills);
  if (!id) return null;
  ally.skills.push({ id, cd: 0 });
  pushLog(draft, MESSAGES.learned(name, skillById(id).name));
  return id;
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
 * 覚えるときの返事として受け付けるか: 覚えない（null）か、忘れられる枠（専用技は忘れられない。GD 249 章）。
 * @param {GameState} state
 * @param {number | null} forget
 * @returns {boolean}
 */
export function canForget(state, forget) {
  const unit = state.skillOffer && learnerOf(state, state.skillOffer);
  return forget === null || !unit || !unit.skills[forget] || forgetSlots(unit.skills).includes(forget);
}

/** 入れ替えの画面の index 番目（0 始まり）の選択肢が忘れる枠の番号。なければ null @param {GameState} state @param {number} index */
export const forgetAt = (state, index) => forgetSlots((state.skillOffer && learnerOf(state, state.skillOffer)?.skills) ?? [])[index] ?? null;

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
  if (forget === null || !unit.skills[forget]) pushLog(draft, MESSAGES.learnSkipped(name(offer.skill)));
  else {
    pushLog(draft, MESSAGES.learnReplaced(name(unit.skills[forget].id), name(offer.skill)));
    unit.skills[forget] = { id: offer.skill, cd: 0 };
  }
  nextAllyPick(draft); // 待っていた仲間のスキルの 2 択（GD 157 章）
}

/**
 * 1 ターンの終わりの時間の経過: クールタイム −1、能力アップの残りターン −1、足止め・魅了・かすみと清めの守りの残りターン −1。
 * 眠りは本人の手番で減らす。毒と炎上は poison.js。
 * @param {GameState} draft
 */
export function tickStatus(draft) {
  if (draft.player.artCd) draft.player.artCd -= 1; // 大技の待ち（GD 249.5）
  tickLink(draft.player);
  for (const u of [draft.player, ...draft.allies, ...draft.monsters]) {
    if ("skills" in u) for (const s of u.skills) if (s.cd > 0) s.cd -= 1;
    if (u.buff) u.buff = tickBuff(u.buff);
    if ("equipment" in u && u.ward) {
      if (u.ward > 1) u.ward -= 1;
      else delete u.ward;
    }
    if (u.ail.bind > 0) u.ail.bind -= 1;
    for (const k of /** @type {const} */ (["enchant", "haze"])) {
      const left = (u.ail[k] ?? 0) - 1;
      if (left > 0) u.ail[k] = left;
      else delete u.ail[k];
    }
  }
}
