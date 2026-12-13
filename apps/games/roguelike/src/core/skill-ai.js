// スキルを使う判断と効果（GD 16 章）。判断は乱数を使わない決まった順。効果の命中とダメージは通常の攻撃と同じ式。
import { addBuff, wantsBuff } from "./buffs.js";
import { heroName } from "./hero-name.js";
import { SKILL_RULES, skillById } from "../data/skills.js";
import { MESSAGES } from "../data/messages.js";
import { bearing, canReach, canStepBody, cellsOf, centerOf, contact, covers, distance } from "./body.js";
import { rollAttack } from "./combat.js";
import { boosted, specialAmount, unitPower } from "./effective.js";
import { cooldownOf, resistsEnchant, wardsAilments } from "./gear-effects.js";
import { canStep } from "./map.js";
import { canSee } from "./vision.js";
import { isBlocked } from "./units.js";
import { isStrongFoe, monsterName } from "./monster.js";
import { pushEvent, pushLog } from "./log.js";
import { damageEnemy, hurtParty, leadRate } from "./actions.js";
import { aimable } from "./midboss-guard.js";
import { realDamage } from "./boss-gate.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {Player | Ally | Monster} Unit */
/** @typedef {{ slot: number, targets: Unit[] }} SkillChoice */

/** スキルを考える種類の順（chooseSkill の優先順） */
const KIND_ORDER = /** @type {const} */ (["heal", "area", "status", "buff", "strike", "ranged"]);
/** @typedef {typeof KIND_ORDER[number]} SkillKindOrder */

/** 能力アップを使い始める、見えている敵までの距離 */
const BUFF_WHEN_FOE_WITHIN = 3;

/**
 * user（仲間か敵）がスキルを使えるなら使って true。仲間は useSkills が false なら使わない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally | Monster} user
 * @param {readonly SkillKindOrder[]} [kinds] 考える種類（既定はすべて。HP が減って下がる仲間は ["heal"]）
 * @returns {boolean}
 */
export function trySkill(draft, rng, user, kinds = KIND_ORDER) {
  if ("useSkills" in user && !user.useSkills) return false;
  const isEnemy = draft.monsters.includes(user);
  const foes = isEnemy ? [draft.player, ...draft.allies] : draft.monsters.filter(aimable);
  const friends = isEnemy ? draft.monsters : [draft.player, ...draft.allies];
  const choice = chooseSkill(draft, user, foes, friends, kinds);
  if (!choice) return false;
  useSkill(draft, rng, user, choice, isEnemy);
  return true;
}

/**
 * 使うスキルと相手を決める（使えるもの = クールタイム 0）。優先順:
 * 1 回復（HP が healBelow を切った味方がいる） 2 範囲（隣の敵が 2 体以上） 3 状態異常（届く敵がまだかかっていない）
 * 4 能力アップ（3 マス以内に敵が見えていて、まだ上がっていない） 5 強い一撃（隣に敵） 6 遠距離（隣に敵がいない＝前が詰まっている・離れている）
 * @param {GameState} state
 * @param {Ally | Monster} user
 * @param {Unit[]} foes
 * @param {Unit[]} friends user を含む
 * @param {readonly SkillKindOrder[]} [kinds] 考える種類（既定はすべて）
 * @returns {SkillChoice | null}
 */
export function chooseSkill(state, user, foes, friends, kinds = KIND_ORDER) {
  const noGuard = state.floor < SKILL_RULES.foeGuardFrom && state.monsters.includes(/** @type {Monster} */ (user)); // 浅い階の敵は、防御の上がるスキルを使わない（GD 103 章）
  const ready = user.skills.map((s, slot) => ({ slot, skill: skillById(s.id), cd: s.cd })).filter((r) => r.cd === 0 && !(noGuard && raisesGuard(r.skill)));
  if (ready.length === 0) return null;
  const seen = foes.filter((f) => canSee(state.map, user, f));
  const adjacent = seen.filter((f) => canReach(state.map, user, f));
  /** @param {Unit} u */
  const maxHp = (u) => unitPower(state, u).hp;
  for (const kind of KIND_ORDER.filter((k) => kinds.includes(k))) {
    for (const r of ready.filter((x) => x.skill.kind === kind)) {
      const range = r.skill.range ?? 1;
      /** @type {Unit[]} */
      let targets = [];
      if (kind === "heal") {
        const hurt = friends.filter((f) => distance(user, f) <= range && canSee(state.map, user, f) && f.hp < maxHp(f) * SKILL_RULES.healBelow);
        targets = hurt.sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b)).slice(0, 1);
      } else if (kind === "area") {
        targets = adjacent.length >= 2 ? adjacent : [];
      } else if (kind === "status") {
        const ail = /** @type {import("../data/skills.js").Ailment} */ (r.skill.ail);
        targets = seen.filter((f) => distance(user, f) <= range && !f.ail[ail] && !(ail === "enchant" && resistsEnchant(f))).slice(0, 1);
      } else if (kind === "buff") {
        const near = seen.some((f) => distance(user, f) <= BUFF_WHEN_FOE_WITHIN);
        targets = near && wantsBuff(user, r.skill) ? friends.filter((f) => f === user || (distance(user, f) <= range && wantsBuff(f, r.skill))) : [];
      } else if (kind === "strike") {
        targets = adjacent.slice(0, 1);
      } else if (adjacent.length === 0) {
        targets = seen.filter((f) => inLine(state, user, f, range, foes)).slice(0, 1);
      }
      if (targets.length > 0) return { slot: r.slot, targets };
    }
  }
  return null;
}

/**
 * 遠距離で狙えるか: 直線（縦・横・斜め）で 2〜range マス先、間のマスは通れて敵がいない（味方はいてよい）。
 * @param {GameState} state
 * @param {Unit} from
 * @param {Unit} to
 * @param {number} range
 * @param {Unit[]} foes
 * @returns {boolean}
 */
export function inLine(state, from, to, range, foes) {
  if (distance(from, to) < 2) return false;
  return cellsOf(from).some((a) => cellsOf(to).some((b) => clearLine(state, a, b, range, foes.filter((f) => f !== to))));
}

/**
 * マス from から to まで、縦・横・斜めにまっすぐ range マス以内で、間に壁も foes もないか。
 * @param {GameState} state
 * @param {import("@kit/grid").Point} from
 * @param {import("@kit/grid").Point} to
 * @param {number} range
 * @param {readonly import("./body.js").Body[]} foes
 * @returns {boolean}
 */
function clearLine(state, from, to, range, foes) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.max(Math.abs(dx), Math.abs(dy));
  if (dist < 2 || dist > range || (dx !== 0 && Math.abs(dx) !== dist) || (dy !== 0 && Math.abs(dy) !== dist)) return false;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  let prev = { x: from.x, y: from.y };
  for (let i = 1; i <= dist; i++) {
    const p = { x: from.x + sx * i, y: from.y + sy * i };
    if (!canStep(state.map, prev, p)) return false;
    if (i < dist && foes.some((f) => covers(f, p))) return false;
    prev = p;
  }
  return true;
}

/**
 * スキルを使う: クールタイムを入れ、事実（skill）とログを残し、種類ごとの効果を相手に与える。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Unit} user 仲間・敵・主人公（GD 21 章）
 * @param {SkillChoice} choice
 * @param {boolean} isEnemy
 */
export function useSkill(draft, rng, user, choice, isEnemy) {
  const slot = user.skills[choice.slot];
  const skill = skillById(slot.id);
  const foeGuard = isEnemy && raisesGuard(skill) ? SKILL_RULES.foeGuard : { turns: 0, cooldown: 0 }; // 敵の防御アップは短く、間もあく（GD 104 章）
  slot.cd = cooldownOf(user, skill.cooldown + foeGuard.cooldown, skill.steady);
  pushLog(draft, MESSAGES.skillUsed(nameOf(draft, user), skill.name));
  pushEvent(draft, { kind: "skill", at: centerOf(user), unit: refOf(draft, user), skill: skill.id });
  for (const t of choice.targets) {
    const name = nameOf(draft, t);
    switch (skill.kind) {
      case "heal": {
        const max = unitPower(draft, t).hp;
        const amount = Math.max(0, Math.min(max - t.hp, Math.floor(max * (skill.power ?? 0))));
        t.hp += amount;
        pushEvent(draft, { kind: "heal", unit: refOf(draft, t), amount });
        pushLog(draft, MESSAGES.skillHeal(name, amount));
        break;
      }
      case "buff":
        addBuff(t, { atk: skill.buff?.atk ?? 1, def: skill.buff?.def ?? 1, turns: Math.max(1, (skill.turns ?? 1) + foeGuard.turns) });
        pushEvent(draft, { kind: "effect", at: centerOf(t), effect: "boost" });
        pushLog(draft, MESSAGES.skillBuff(name));
        break;
      case "status": {
        const ail = /** @type {import("../data/skills.js").Ailment} */ (skill.ail);
        afflict(draft, user, t, ail, skill);
        break;
      }
      default: {
        if (!alive(draft, t)) continue; // 先の相手への効果で、もう倒れている
        const lead = !isEnemy && user !== draft.player ? leadRate(draft) : 1;
        const gear = "equipment" in user ? 1 + specialAmount(user.equipment, "skillUp") : 1; // 双星の首飾り（GD 70 章）
        const atk = unitPower(draft, user).atk * (skill.power ?? 1) * lead * gear;
        const { hit, damage } = rollAttack(rng, isEnemy ? atk : boosted(draft, atk), unitPower(draft, t).def, skill.hitRate);
        const dealt = isEnemy ? damage : realDamage(draft, /** @type {Monster} */ (t), damage);
        pushEvent(draft, { kind: "attack", ...contact(user, t), attacker: refOf(draft, user), target: refOf(draft, t), hit, damage: dealt, skill: skill.id });
        if (!hit) { pushLog(draft, MESSAGES.skillMiss(name)); continue; }
        pushLog(draft, MESSAGES.skillHit(name, dealt));
        if (isEnemy) hurtParty(draft, /** @type {Player | Ally} */ (t), damage);
        else damageEnemy(draft, rng, /** @type {Monster} */ (t), damage, /** @type {Ally} */ (user));
        if (draft.status !== "playing") return;
        if (skill.drain) drainHp(draft, user, Math.floor(damage * skill.drain));
        if (skill.ail && alive(draft, t) && t.hp > 0) afflict(draft, user, t, skill.ail, skill);
        if (skill.push && alive(draft, t)) pushAway(draft, user, t, skill.push);
      }
    }
  }
}

/** 防御の上がるスキルか @param {Readonly<import("../data/skills.js").Skill>} skill @returns {boolean} */
function raisesGuard(skill) {
  return (skill.buff?.def ?? 1) > 1;
}

/**
 * 状態異常の続くターン数（中ボス・大ボスには strongTurns）。
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @param {boolean} strong
 * @returns {number}
 */
export function ailTurns(skill, strong) {
  return (strong ? skill.strongTurns : undefined) ?? skill.turns ?? 1;
}

/** 状態異常にする（防ぐ装備があれば防ぐ。短いもので縮めない） @param {GameState} draft @param {Unit} user @param {Unit} t @param {import("../data/skills.js").Ailment} ail @param {Readonly<import("../data/skills.js").Skill>} skill */
function afflict(draft, user, t, ail, skill) {
  const name = nameOf(draft, t);
  if (wardsAilments(t)) { pushLog(draft, MESSAGES.warded(name)); return; }
  t.ail[ail] = Math.max(t.ail[ail] ?? 0, ailTurns(skill, draft.monsters.includes(/** @type {Monster} */ (t)) && isStrongFoe(/** @type {Monster} */ (t))));
  pushEvent(draft, { kind: "effect", at: contact(user, t).to, effect: ail, from: contact(user, t).from, skill: skill.id });
  pushLog(draft, MESSAGES.skillAil(name, MESSAGES.ailText[ail]));
}

/** 与えたダメージの分だけ回復する @param {GameState} draft @param {Unit} user @param {number} gain */
function drainHp(draft, user, gain) {
  const amount = Math.min(unitPower(draft, user).hp - user.hp, gain);
  if (amount <= 0 || user.hp <= 0) return;
  user.hp += amount;
  pushLog(draft, MESSAGES.drained(nameOf(draft, user), amount));
  pushEvent(draft, { kind: "heal", unit: refOf(draft, user), amount });
}

/**
 * t を user から見て奥へ cells マスまで押す（壁・ほかの駒で止まる）。中ボス・大ボスと、潜っている敵は動かない。
 * @param {GameState} draft
 * @param {Unit} user
 * @param {Unit} t
 * @param {number} cells
 */
function pushAway(draft, user, t, cells) {
  if (draft.monsters.includes(/** @type {Monster} */ (t)) && (isStrongFoe(/** @type {Monster} */ (t)) || !aimable(/** @type {Monster} */ (t)))) return;
  const v = bearing(user, t);
  for (let i = 0; i < cells; i++) {
    const to = { x: t.x + v.x, y: t.y + v.y };
    if (!canStepBody(draft.map, t, to) || isBlocked(draft, t, to)) return;
    t.x = to.x;
    t.y = to.y;
  }
}

/** @param {GameState} draft @param {Unit} u @returns {boolean} */
function alive(draft, u) {
  return u === draft.player || draft.allies.includes(/** @type {Ally} */ (u)) || draft.monsters.includes(/** @type {Monster} */ (u));
}

/** @param {GameState} draft @param {Unit} u @returns {string} */
function nameOf(draft, u) {
  return u === draft.player ? heroName(draft) : monsterName(/** @type {Monster} */ (u));
}

/** @param {GameState} draft @param {Unit} u @returns {import("./log.js").UnitRef} */
function refOf(draft, u) {
  return u === draft.player ? "player" : /** @type {Monster} */ (u).id;
}
