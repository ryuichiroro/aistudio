// スキルの攻撃が相手に当たったときの効果（GD 16・117 章）: ダメージ、吸収・状態異常・押し飛ばしと、連続攻撃・飛び込み・引き寄せ・反動・弱体など。使う判断は skill-ai.js。
import { addBuff } from "./buffs.js";
import { healPower, heroGuardRate } from "./passive-effects.js";
import { heroName } from "./hero-name.js";
import { MESSAGES } from "../data/messages.js";
import { speciesById } from "../data/monsters.js";
import { BURN_TEXT } from "../data/burn.js";
import { strongAilTurns } from "../data/skill-desc.js";
import { TRICK_TEXT } from "../data/skills3.js";
import { bearing, canStepBody, centerOf, contact, distance } from "./body.js";
import { rollAttack } from "./combat.js";
import { allyMayHit, skillHitRate } from "./combo.js";
import { countCrit } from "./crit-streak.js";
import { boosted, leadRate, specialAmount, unitPower } from "./effective.js";
import { bossGuardRate } from "./boss-talents.js";
import { kindleNear } from "./kindle.js";
import { formationPullBonus } from "./formation-talents.js";
import { legendHitRate } from "./legend-talents.js";
import { leech, talentAmount } from "./talents.js";
import { defFactor, partyDamage, rollEvade, wardsAilments } from "./gear-effects.js";
import { canStand, isBlocked } from "./units.js";
import { isStrongFoe } from "./monster.js";
import { unitName } from "./unit-name.js";
import { pushEvent, pushLog } from "./log.js";
import { addAilment, burnStage } from "./skills.js";
import { blame, blameSkill } from "./ally-danger.js";
import { partyHit, hurtParty } from "./actions.js";
import { aimable } from "./midboss-guard.js";
import { realDamage } from "./boss-gate.js";
import { shareHit, stanceBack } from "./foe-guard.js";
import { drainUp, kindleFervor } from "./hero-synergy.js";
import { braced, heroPush } from "./hero-push.js";
import { spendGale } from "./hero-swap.js";
import { bumpInto, strikePower, tradePlaces } from "./skill-extras.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {Player | Ally | Monster} Unit */
/** @typedef {Readonly<import("../data/skills.js").Skill>} Skill */

/** HP がこの割合以下なら「半分以下」（finish・grudge） */
export const HALF = 0.5;

/**
 * 攻撃のスキルで user が t を打つ（hits 回。途中で相手か自分が倒れたら終わり）。当たれば追加の効果も。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Unit} user
 * @param {Unit} t
 * @param {Skill} skill
 * @param {boolean} isEnemy
 * @param {Set<object>} [excluded] 巻き込みの対象外
 */
export function strikeWith(draft, rng, user, t, skill, isEnemy, excluded = new Set()) {
  if (!isEnemy && skill.kind === "strike") { // 反撃の構え（GD 164 章）: 隣を打つ技は届かない
    const back = stanceBack(draft, rng, /** @type {Monster} */ (t), /** @type {Player | Ally} */ (user), unitPower(draft, user).def);
    if (back !== null) { hurtParty(draft, /** @type {Player | Ally} */ (user), back, blame(/** @type {Monster} */ (t), "counter")); return; }
  }
  if (skill.leap) leapTo(draft, user, t);
  let total = 0;
  let landed = false;
  const fire = skill.detonate ? burnStage(t) : 0; // 打つ前の段階で決める（GD 262 章）
  const held = !isEnemy && braced(/** @type {Monster} */ (t)); // 当たって正体を現しても、使う前の表示のとおり動かない
  const thirst = drainUp(draft, user, t, skill);
  for (let i = 0; i < (skill.hits ?? 1) && alive(draft, t) && t.hp > 0; i++) {
    const damage = hitOnce(draft, rng, user, t, skill, isEnemy, excluded);
    if (draft.status !== "playing") return;
    if (damage === null) continue;
    landed = true;
    total += damage;
  }
  if (landed) {
    kindleFervor(draft, user, skill);
    if (fire > 0 && !isEnemy) kindleNear(draft, /** @type {Monster} */ (t), skill.id, skill.detonate?.spread);
    if (skill.drain) drainHp(draft, user, total * skill.drain * thirst);
    if (skill.recoil) recoil(draft, user, Math.floor(total * skill.recoil));
    if (alive(draft, t) && t.hp > 0) {
      if (skill.stagger && !isEnemy) {
        /** @type {Monster} */ (t).stagger = draft.turn;
        pushLog(draft, TRICK_TEXT.staggered(nameOf(draft, t)));
      }
      if (skill.ail) afflict(draft, user, t, skill.ail, skill);
      if (skill.weaken) weaken(draft, t, skill);
      if (user === draft.player) heroPush(draft, rng, /** @type {Monster} */ (t), skill, held);
      else if (skill.push) pushAway(draft, user, t, skill);
      const magnet = !isEnemy && skill.kind === "ranged" ? talentAmount(user, "magnetPull") : 0;
      const extra = magnet && "species" in t && speciesById(t.species).lineage === "machine" ? magnet : 0;
      const pull = (skill.pull ? skill.pull + formationPullBonus(draft, user) : 0) + extra;
      if (pull) pullNear(draft, user, t, pull);
    }
  }
  if (landed && skill.trade) tradePlaces(draft, user, skill);
  if (skill.retreat) hopBack(draft, user, t, skill.retreat);
}

/**
 * 仲間 1 体が、その場から foe を打つ（狩りの号令・風の連撃と、壁当ての追撃）。ふだんの行動とは別で、位置は変えない。相手が倒れたか、攻撃してはいけなくなっていれば出さない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {Monster} foe
 * @param {Skill} skill id が空なら、演出は通常の攻撃と同じ
 * @param {() => void} [before] 打つ直前に呼ぶ（ログ用）
 */
export function followUp(draft, rng, ally, foe, skill, before) {
  if (draft.status !== "playing" || !draft.allies.includes(ally) || !draft.monsters.includes(foe) || foe.hp <= 0 || !allyMayHit(foe)) return;
  before?.();
  strikeWith(draft, rng, ally, foe, skill, false);
  spendGale(ally);
}

/** 1 回打つ。当たればダメージ（守りを数える前）、外れれば null @param {GameState} draft @param {Rng} rng @param {Unit} user @param {Unit} t @param {Skill} skill @param {boolean} isEnemy @param {Set<object>} excluded @returns {number | null} */
function hitOnce(draft, rng, user, t, skill, isEnemy, excluded) {
  const name = nameOf(draft, t);
  const lead = !isEnemy && user !== draft.player ? leadRate(draft) : 1;
  const gear = "equipment" in user ? 1 + specialAmount(user.equipment, "skillUp") : 1; // 双星の首飾り（GD 70 章）
  const finish = skill.finish && t.hp <= unitPower(draft, t).hp * HALF ? skill.finish : 1;
  const grudge = skill.grudge && user.hp <= unitPower(draft, user).hp * HALF ? skill.grudge : 1;
  const blast = 1 + (skill.detonate?.rate ?? 0) * burnStage(t);
  const atk = unitPower(draft, user).atk * strikePower(draft, user, t, skill) * blast * lead * gear * finish * grudge * (1 + (skill.reach ?? 0) * Math.max(0, distance(user, t) - 1));
  const defense = unitPower(draft, t).def * ("equipment" in user ? defFactor(user.equipment) : 1) * (1 - (skill.pierceDef ?? 0));
  const hitRate = isEnemy ? skill.hitRate : legendHitRate(draft, user, skillHitRate(/** @type {Monster} */ (t), skill));
  const roll = rollAttack(rng, isEnemy ? atk : boosted(draft, atk), defense, hitRate);
  const evaded = roll.hit && isEnemy && rollEvade(draft, rng, t, user); // 味方は敵のスキルもかわす。敵はスキルをかわさない（GD 170 章）
  const hit = roll.hit && !evaded;
  const result = { critical: false };
  const full = !hit ? 0 : isEnemy
    ? Math.max(1, Math.floor(roll.damage * heroGuardRate(draft, user, t) * bossGuardRate(draft, user, t)))
    : partyDamage(draft, rng, /** @type {Player | Ally} */ (user), /** @type {Monster} */ (t), roll.damage, skill, result);
  const damage = skill.kind === "area" ? full : shareHit(draft, rng, t, full, user); // 隣にかばう者がいれば分け合う（範囲の技は除く）
  const dealt = isEnemy ? damage : realDamage(draft, /** @type {Monster} */ (t), damage);
  pushEvent(draft, { kind: "attack", ...contact(user, t), attacker: refOf(draft, user), target: refOf(draft, t), hit, damage: dealt, ...(skill.id ? { skill: skill.id } : {}), ...result, ...(user === draft.player ? countCrit(draft, result.critical) : {}) });
  if (!hit) { pushLog(draft, evaded ? MESSAGES.evaded(name) : MESSAGES.skillMiss(name)); return null; }
  pushLog(draft, MESSAGES.skillHit(name, dealt));
  if (skill.detonate) { // 当たったら炎上を使い切る。先に消すので、この一撃で倒しても燃え広がりとは重ならない
    delete t.ail.burn;
    delete t.ail.burnStage;
  }
  if (isEnemy) {
    hurtParty(draft, /** @type {Player | Ally} */ (t), damage, blameSkill(/** @type {Monster} */ (user), skill.id));
    leech(draft, /** @type {Monster} */ (user), damage, unitPower(draft, user).hp, nameOf(draft, user));
  } else partyHit(draft, rng, /** @type {Player | Ally} */ (user), /** @type {Monster} */ (t), damage, excluded);
  return damage;
}

/**
 * 状態異常の続くターン数（中ボス・大ボスには strongTurns か、半分。GD 262 章）。
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @param {boolean} strong
 * @returns {number}
 */
export function ailTurns(skill, strong) {
  return strong ? strongAilTurns(skill) : skill.turns ?? 1;
}

/** 状態異常にする（防ぐ装備があれば防ぐ。短いもので縮めない） @param {GameState} draft @param {Unit} user @param {Unit} t @param {import("../data/skills.js").Ailment} ail @param {Readonly<import("../data/skills.js").Skill>} skill */
export function afflict(draft, user, t, ail, skill) {
  const name = nameOf(draft, t);
  if (skill.stoke && burnStage(t) === 0) return;
  if (wardsAilments(t)) { pushLog(draft, MESSAGES.warded(name)); return; }
  const onFoe = draft.monsters.includes(/** @type {Monster} */ (t));
  addAilment(t, ail, onFoe ? ailTurns(skill, isStrongFoe(/** @type {Monster} */ (t))) : skill.foeTurns ?? ailTurns(skill, false), skill.id, skill.burnUp);
  const stage = ail === "burn" ? burnStage(t) : 0;
  pushEvent(draft, { kind: "effect", at: contact(user, t).to, effect: ail, from: contact(user, t).from, skill: skill.id, ...(stage ? { stage, unit: refOf(draft, t) } : {}) });
  pushLog(draft, MESSAGES.skillAil(name, ail === "burn" ? BURN_TEXT.caught(stage) : MESSAGES.ailText[ail]));
}

/** 与えたダメージの分だけ回復する（切り捨て。主人公には体力の効果も掛かる） @param {GameState} draft @param {Unit} user @param {number} gain */
function drainHp(draft, user, gain) {
  const amount = Math.min(unitPower(draft, user).hp - user.hp, healPower(draft.player, gain, user, false));
  if (amount <= 0 || user.hp <= 0) return;
  user.hp += amount;
  pushLog(draft, MESSAGES.drained(nameOf(draft, user), amount));
  pushEvent(draft, { kind: "heal", unit: refOf(draft, user), amount });
}

/**
 * t を user から見て奥へ skill.push マスまで押す（壁・ほかの駒で止まる。bump があれば、ぶつかって足も止まる）。主人公の押す技は hero-push.js。中ボス・大ボスと、潜っている敵は動かない。
 * @param {GameState} draft
 * @param {Unit} user
 * @param {Unit} t
 * @param {Skill} skill
 */
function pushAway(draft, user, t, skill) {
  if (rooted(draft, t)) return;
  const v = bearing(user, t);
  for (let i = 0; i < (skill.push ?? 0); i++) {
    const to = { x: t.x + v.x, y: t.y + v.y };
    if (!canStepBody(draft.map, t, to) || isBlocked(draft, t, to)) { if (skill.bump) bumpInto(draft, t, skill.bump, skill.id); return; }
    t.x = to.x;
    t.y = to.y;
  }
}

/**
 * t を user のほうへ cells マスまで引き寄せる（隣まで。壁・ほかの駒で止まる）。中ボス・大ボスと、潜っている敵は動かない。
 * @param {GameState} draft
 * @param {Unit} user
 * @param {Unit} t
 * @param {number} cells
 */
function pullNear(draft, user, t, cells) {
  if (rooted(draft, t)) return;
  for (let i = 0; i < cells && distance(user, t) > 1; i++) {
    const v = bearing(t, user);
    const to = { x: t.x + v.x, y: t.y + v.y };
    if (!canStepBody(draft.map, t, to) || isBlocked(draft, t, to)) return;
    t.x = to.x;
    t.y = to.y;
  }
}

/** 押しも引きもできない敵か @param {GameState} draft @param {Unit} t @returns {boolean} */
export function rooted(draft, t) {
  return draft.monsters.includes(/** @type {Monster} */ (t)) && (isStrongFoe(/** @type {Monster} */ (t)) || !aimable(/** @type {Monster} */ (t)));
}

/** t のそばへ飛び込む（t に近いマスから順に、立てる所へ。間の駒は飛び越える）。足止め中と、立てる所がないときはその場から @param {GameState} draft @param {Unit} user @param {Unit} t */
function leapTo(draft, user, t) {
  if (user.ail.bind > 0) return;
  const { from, to } = contact(user, t);
  const v = { x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) };
  for (let i = distance(user, t) - 1; i > 0; i--) {
    const at = { x: user.x + v.x * i, y: user.y + v.y * i };
    if (!canStand(draft, user, at)) continue;
    user.x = at.x;
    user.y = at.y;
    return;
  }
}

/** t から離れる向きへ cells マスまで下がる（壁・駒で止まる。足止め中は下がれない） @param {GameState} draft @param {Unit} user @param {Unit} t @param {number} cells */
function hopBack(draft, user, t, cells) {
  if (user.ail.bind > 0 || user.hp <= 0) return;
  const v = bearing(t, user);
  for (let i = 0; i < cells; i++) {
    const to = { x: user.x + v.x, y: user.y + v.y };
    if (!canStepBody(draft.map, user, to) || isBlocked(draft, user, to)) return;
    user.x = to.x;
    user.y = to.y;
  }
}

/** 反動のダメージ（HP 1 で止まる） @param {GameState} draft @param {Unit} user @param {number} damage */
function recoil(draft, user, damage) {
  const amount = Math.min(user.hp - 1, damage);
  if (amount <= 0) return;
  user.hp -= amount;
  pushLog(draft, TRICK_TEXT.recoiled(nameOf(draft, user), amount));
}

/** 能力を下げる（重ねがけは buffs.js の決まり。敵を弱らせる補助スキル hex も使う） @param {GameState} draft @param {Unit} t @param {Skill} skill */
export function weaken(draft, t, skill) {
  const rate = skill.weaken ?? { atk: 1, def: 1 };
  addBuff(t, { ...rate, turns: skill.turns ?? 1 });
  pushEvent(draft, { kind: "effect", at: centerOf(t), effect: "weaken" });
  pushLog(draft, TRICK_TEXT.weakened(nameOf(draft, t), rate));
}

/** まだ盤面にいるか @param {GameState} draft @param {Unit} u @returns {boolean} */
export function alive(draft, u) {
  return u === draft.player || draft.allies.includes(/** @type {Ally} */ (u)) || draft.monsters.includes(/** @type {Monster} */ (u));
}

/** @param {GameState} draft @param {Unit} u @returns {string} */
export function nameOf(draft, u) {
  return u === draft.player ? heroName(draft) : unitName(draft, /** @type {Monster} */ (u));
}

/** @param {GameState} draft @param {Unit} u @returns {import("./log.js").UnitRef} */
export function refOf(draft, u) {
  return u === draft.player ? "player" : /** @type {Monster} */ (u).id;
}
