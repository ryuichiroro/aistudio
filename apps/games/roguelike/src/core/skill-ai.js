// スキルを使う判断と効果（GD 16 章）。判断は乱数を使わない決まった順。効果の命中とダメージは通常の攻撃と同じ式。
import { addBuff, buffParts, wantsBuff } from "./buffs.js";
import { CLASS_RULES, CLASS_TEXT } from "../data/classes.js";
import { SKILL_RULES } from "../data/skills.js";
import { BURN } from "../data/burn.js";
import { MESSAGES } from "../data/messages.js";
import { canReach, cellsOf, centerOf, contact, covers, distance } from "./body.js";
import { unitPower } from "./effective.js";
import { cooldownOf, resistsEnchant } from "./gear-effects.js";
import { canStep } from "./map.js";
import { canSee } from "./vision.js";
import { pushEvent, pushLog } from "./log.js";
import { burnStage, canEnvenom, hasAnyAil, isAiling, noAilments, slotSkill } from "./skills.js";
import { HALF, afflict, alive, nameOf, refOf, strikeWith, weaken } from "./skill-strike.js";
import { aimable } from "./midboss-guard.js";
import { allyMayHit } from "./combo.js";
import { byTaunt } from "./ally-class.js";
import { rankThreats } from "./tank.js";
import { quarryFirst } from "./quarry.js";
import { attacks } from "./hero-synergy.js";
import { healPower } from "./passive-effects.js";
import { spendGale } from "./hero-swap.js";
import { braceUp, pincered, reelIn, strikeOrder, tradePartner } from "./skill-extras.js";
import { allyForm } from "../data/skill-roles.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {Player | Ally | Monster} Unit */
/** @typedef {{ slot: number, targets: Unit[] }} SkillChoice */

/** スキルを考える種類の順（chooseSkill の優先順） */
export const KIND_ORDER = /** @type {const} */ (["heal", "cure", "area", "status", "hex", "buff", "strike", "ranged"]);
/** @typedef {typeof KIND_ORDER[number]} SkillKindOrder */

/**
 * user（仲間か敵）がスキルを使えるなら使って true。仲間は useSkills が false なら使わない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally | Monster} user
 * @param {readonly SkillKindOrder[]} [kinds] 考える種類（既定はすべて。HP が減って下がる仲間は ["heal"]）
 * @param {Monster | null} [support] 通路で前の味方が捉えた援護対象。遠距離攻撃だけに使う
 * @param {boolean} [stay] 今のマスを離れるスキル（飛び込む・飛びのく）を使わないか（予告のそばで待つ仲間。GD 140 章）
 * @param {number} [healBelow] 回復を始める HP の割合（省けばクラスごとの値。敵が眠っている間は高い。GD 250 章）
 * @returns {boolean}
 */
export function trySkill(draft, rng, user, kinds = KIND_ORDER, stay = false, support = null, healBelow = undefined) {
  if ("useSkills" in user && !user.useSkills) return false;
  const isEnemy = draft.monsters.includes(user);
  const foes = isEnemy ? byTaunt([draft.player, ...draft.allies], draft)
    : quarryFirst(draft, user.role === "tank" ? rankThreats(draft, user, draft.monsters.filter(aimable)) : draft.monsters.filter(aimable));
  const friends = isEnemy ? draft.monsters : [draft.player, ...draft.allies];
  const choice = chooseSkill(draft, user, foes, friends, kinds, stay, support, healBelow);
  if (!choice) return false;
  useSkill(draft, rng, user, choice, isEnemy);
  return true;
}

/**
 * 使うスキルと相手を決める（使えるもの = クールタイム 0）。優先順:
 * 1 回復（HP が healBelow を切った味方がいる） 2 治す（状態異常の味方がいる） 3 範囲（届く敵が 2 体以上） 4 状態異常（届く敵がまだかかっていない） 5 弱らせる（届く敵がまだ弱っていない）
 * 6 能力アップ（buffWithin マス以内に敵が見えていて、まだ上がっていない） 7 強い一撃（隣に敵） 8 遠距離（隣に敵がいない＝前が詰まっている・離れている）
 * 条件つきの攻撃（finish・grudge・prey・pincer・versus）は、条件を満たすものから先に使う。満たさない打撃（finish・grudge）は温存して通常の攻撃に任せる（GD 163 章）。
 * サポートの仲間は早めに回復し、敵が見えたらすぐ能力アップする（data/classes.js の CLASS_RULES.ai。GD 157 章）。
 * 仲間は、眠っている敵に攻撃のスキル（2・5・6）を使わない。状態異常は眠りを覚まさないので使う（GD 134 章）。
 * @param {GameState} state
 * @param {Ally | Monster} user
 * @param {Unit[]} foes
 * @param {Unit[]} friends user を含む
 * @param {readonly SkillKindOrder[]} [kinds] 考える種類（既定はすべて）
 * @param {Monster | null} [support] 通路で前の味方が捉えた援護対象。遠距離攻撃だけに使う
 * @param {boolean} [stay] 今のマスを離れるスキルを除くか
 * @param {number} [healBelow] 回復を始める HP の割合（省けばクラスごとの値）
 * @returns {SkillChoice | null}
 */
export function chooseSkill(state, user, foes, friends, kinds = KIND_ORDER, stay = false, support = null, healBelow = undefined) {
  const isEnemy = state.monsters.includes(/** @type {Monster} */ (user));
  const noGuard = state.floor < SKILL_RULES.foeGuardFrom && isEnemy; // 浅い階の敵は、防御の上がるスキルを使わない（GD 103 章）
  const ready = user.skills.map((s, slot) => ({ slot, skill: isEnemy ? slotSkill(s) : allyForm(slotSkill(s)), cd: s.cd })).filter((r) => r.cd === 0 && !(noGuard && raisesGuard(r.skill)) && !(stay && (r.skill.leap || r.skill.retreat || tradePartner(state, user, r.skill))));
  if (ready.length === 0) return null;
  const seen = foes.filter((f) => canSee(state.map, user, f));
  const prey = isEnemy ? seen : seen.filter((f) => allyMayHit(/** @type {Monster} */ (f)));
  const adjacent = prey.filter((f) => canReach(state.map, user, f));
  /** @param {Unit} u */
  const maxHp = (u) => unitPower(state, u).hp;
  const ai = CLASS_RULES.ai[/** @type {{ role?: string }} */ (user).role === "support" ? "support" : "normal"];
  for (const kind of KIND_ORDER.filter((k) => kinds.includes(k))) {
    const eager = (/** @type {typeof ready[number]} */ r) => (kind === "strike" ? adjacent : kind === "ranged" ? prey : []).some((f) => conditionOf(state, user, f, r.skill) === "met");
    const rows = ready.filter((x) => x.skill.kind === kind);
    for (const r of [...rows.filter(eager), ...rows.filter((x) => !eager(x))]) {
      const range = r.skill.range ?? 1;
      /** @type {Unit[]} */
      let targets = [];
      if (kind === "heal") {
        const hurt = friends.filter((f) => distance(user, f) <= range && canSee(state.map, user, f) && f.hp < maxHp(f) * (healBelow ?? ai.healBelow));
        targets = hurt.sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b)).slice(0, 1);
        if (r.skill.all && targets.length > 0) targets = friends.filter((f) => distance(user, f) <= range && canSee(state.map, user, f) && f.hp < maxHp(f));
      } else if (kind === "cure") {
        targets = friends.filter((f) => distance(user, f) <= range && canSee(state.map, user, f) && isAiling(f)).slice(0, 1);
      } else if (kind === "hex") {
        targets = seen.filter((f) => distance(user, f) <= range && canHex(f)).slice(0, r.skill.all ? undefined : 1);
      } else if (kind === "area") {
        const inside = range > 1 ? prey.filter((f) => distance(user, f) <= range) : adjacent;
        targets = inside.length >= 2 ? inside : [];
      } else if (kind === "status") {
        const ail = /** @type {import("../data/skills.js").Ailment} */ (r.skill.ail);
        targets = seen.filter((f) => distance(user, f) <= range && canAil(f, r.skill));
        const [first] = targets;
        const next = r.skill.spread && first ? seen.find((f) => f !== first && distance(first, f) === 1 && !f.ail[ail]) : undefined;
        if (!r.skill.all) targets = [first, next].filter((f) => f !== undefined);
      } else if (kind === "buff") {
        const near = seen.some((f) => distance(user, f) <= ai.buffWithin);
        targets = near && wantsBuff(user, r.skill) ? friends.filter((f) => f === user || (distance(user, f) <= range && wantsBuff(f, r.skill))) : [];
      } else if (kind === "strike") {
        const able = adjacent.filter((f) => conditionOf(state, user, f, r.skill) !== "unmet");
        const caught = r.skill.pincer ? able.find((f) => pincered(state, user, f)) : undefined; // はさめる相手を先に（GD 275 章）
        targets = caught ? [caught] : able.slice(0, 1);
      } else if (adjacent.length === 0 || tradePartner(state, user, r.skill)) { // 入れ替われるなら、隣に敵がいても撃つ（GD 276 章）
        const shots = support && !prey.includes(support) ? [...prey, support] : prey;
        targets = shots.filter((f) => inLine(state, user, f, range, foes)).slice(0, 1);
        if (targets.length === 0) targets = adjacent.slice(0, 1);
        if (r.skill.pierce && targets.length > 0) targets = pierced(state, user, targets[0], range, shots);
      }
      if (targets.length > 0) return { slot: r.slot, targets };
    }
  }
  return null;
}

/** まだ弱っていない相手か（弱体の技の相手） @param {Unit} f @returns {boolean} */
export function canHex(f) {
  return !buffParts(f.buff).some((p) => p.atk < 1 || p.def < 1);
}

/** skill の状態異常に、まだかかっていない相手か @param {Unit} f @param {Readonly<import("../data/skills.js").Skill>} skill @returns {boolean} */
export function canAil(f, skill) {
  const ail = /** @type {import("../data/skills.js").Ailment} */ (skill.ail);
  if (skill.stoke) return burnStage(f) > 0 && (burnStage(f) < BURN.max || (f.ail.burn ?? 0) <= BURN.stokeAt); // 強まるか、消えかけのときだけあおぐ（GD 262 章）
  return (ail === "poison" ? canEnvenom(f.ail, skill.id) : !f.ail[ail]) && !(ail === "enchant" && resistsEnchant(f));
}

/**
 * 条件つきの攻撃が、今 target に対して条件を満たすか。prey・pincer・versus は足りなくても損がないので、満たさなければ none（GD 163 章）。
 * @param {GameState} state
 * @param {Unit} user
 * @param {Unit} target
 * @param {Readonly<import("../data/skills.js").Skill>} skill
 * @returns {"met" | "unmet" | "none"}
 */
function conditionOf(state, user, target, skill) {
  const half = (/** @type {Unit} */ u) => u.hp <= unitPower(state, u).hp * HALF;
  if (skill.finish) return half(target) ? "met" : "unmet";
  if (skill.grudge) return half(user) ? "met" : "unmet";
  if (skill.versus) return hasAnyAil(target, skill.versus.ail) ? "met" : "none";
  if (skill.pincer) return pincered(state, user, target) ? "met" : "none";
  return !state.monsters.includes(/** @type {Monster} */ (user)) && hasAnyAil(target, skill.prey) ? "met" : "none";
}

/**
 * first を狙う直線上（user から range マス以内、壁まで）にいる敵すべて。手前から順に（GD 117 章）。
 * @param {GameState} state
 * @param {Unit} user
 * @param {Unit} first
 * @param {number} range
 * @param {Unit[]} foes
 * @returns {Unit[]}
 */
function pierced(state, user, first, range, foes) {
  const { from, to } = contact(user, first);
  const v = { x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) };
  /** @type {Unit[]} */
  const hit = [];
  for (let i = 1, at = { x: from.x, y: from.y }; i <= range; i++) {
    const next = { x: at.x + v.x, y: at.y + v.y };
    if (!canStep(state.map, at, next)) break;
    at = next;
    hit.push(...foes.filter((f) => covers(f, at) && !hit.includes(f)));
  }
  return hit.includes(first) ? hit : [first];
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
  const skill = isEnemy ? slotSkill(slot) : allyForm(slotSkill(slot));
  const foeGuard = isEnemy && raisesGuard(skill) ? SKILL_RULES.foeGuard : { turns: 0, cooldown: 0 }; // 敵の防御アップは短く、間もあく（GD 104 章）
  slot.cd = cooldownOf(user, skill.cooldown + foeGuard.cooldown, skill.steady, skill.kind);
  pushLog(draft, MESSAGES.skillUsed(nameOf(draft, user), skill.name));
  pushEvent(draft, { kind: "skill", at: centerOf(user), unit: refOf(draft, user), skill: skill.id });
  const excluded = new Set(/** @type {object[]} */ (choice.targets));
  for (const t of strikeOrder(user, choice.targets, skill)) {
    const name = nameOf(draft, t);
    switch (skill.kind) {
      case "heal": {
        const max = unitPower(draft, t).hp;
        const base = max * (skill.power ?? 0);
        const amount = Math.max(0, Math.min(max - t.hp, healPower(draft.player, base, t, user === draft.player)));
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
      case "cure": {
        t.ail = noAilments();
        const max = unitPower(draft, t).hp;
        const amount = Math.max(0, Math.min(max - t.hp, healPower(draft.player, max * (skill.power ?? 0), t, user === draft.player)));
        t.hp += amount;
        pushEvent(draft, { kind: "heal", unit: refOf(draft, t), amount });
        pushLog(draft, CLASS_TEXT.cured(name));
        break;
      }
      case "hex":
        weaken(draft, t, skill);
        break;
      case "status": {
        const ail = /** @type {import("../data/skills.js").Ailment} */ (skill.ail);
        afflict(draft, user, t, ail, skill);
        if (skill.pull) reelIn(draft, user, t, skill.pull);
        break;
      }
      default: {
        if (!alive(draft, t)) continue; // 先の相手への効果で、もう倒れている
        strikeWith(draft, rng, user, t, skill, isEnemy, excluded);
        if (draft.status !== "playing") return;
      }
    }
  }
  braceUp(draft, user, skill);
  if (attacks(skill)) spendGale(user); // 全部の当たりに掛けてから使い切る（GD 249.3）
}

/** 防御の上がるスキルか @param {Readonly<import("../data/skills.js").Skill>} skill @returns {boolean} */
function raisesGuard(skill) {
  return (skill.buff?.def ?? 1) > 1;
}

