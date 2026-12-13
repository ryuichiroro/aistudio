// 攻撃と、敵を倒したときの処理（経験値・仲間判定・クリア）。draft（reduce 内で複製した state）を直接書き換える。
import { heroName } from "./hero-name.js";
import { speciesById } from "../data/monsters.js";
import { MESSAGES } from "../data/messages.js";
import { canReach, centerOf, contact } from "./body.js";
import { rollAttack } from "./combat.js";
import { allyMayHit, comboRate } from "./combo.js";
import { monsterName } from "./monster.js";
import { allyPower, boosted, monsterPower, partySpecial, playerPower, passiveAmount, specialAmount, unitPower } from "./effective.js";
import { pushEvent, pushLog } from "./log.js";
import { allyGainExp, gainExp } from "./progress.js";
import { rollRecruit } from "./allies.js";
import { uniqueDrops } from "./midboss-ai.js";
import { absorbHit, aimable, midBossDown, parryAttack } from "./midboss-guard.js";
import { gateHit, realDamage } from "./boss-gate.js";
import { buryAlly } from "./graves.js";
import { dropCellNear } from "./equipment.js";
import { itemById } from "../data/items.js";
import { NUSHI_GEAR } from "../data/nushi-gear.js";
import { lordInfo } from "../data/lords.js";
import { EXP_SHARE, WAYPOINTS } from "../data/rules.js";
import { leech, riseAgain, talentAmount } from "./talents.js";
import { TALENT_TEXT } from "../data/talents.js";
import { lostAllies, reviveHero } from "./revive.js";
import { afterStrike, defFactor, guardRate, inflict, strikeRate, endures, hitChance, rollCritical, rollEvade, thornsDamage } from "./gear-effects.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */

/**
 * プレイヤーが monsters[index] を攻撃する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {number} index
 */
export function playerAttack(draft, rng, index) {
  const target = draft.monsters[index];
  const name = monsterName(target);
  const back = parryAttack(draft, rng, target, draft.player, boosted(draft, playerPower(draft).atk), playerPower(draft).def);
  if (back !== null) { if (back > 0) hurtParty(draft, draft.player, back); return; }
  const roll = rollAttack(rng, boosted(draft, playerPower(draft).atk), monsterPower(target).def * defFactor(draft.player.equipment), hitChance(draft, draft.player));
  const evaded = roll.hit && rollEvade(draft, rng, target, draft.player);
  const hit = roll.hit && !evaded;
  const damage = hit ? rollCritical(draft, rng, draft.player, Math.floor(roll.damage * strikeRate(draft.player.equipment, target, draft.player.hp / playerPower(draft).hp) * comboRate(draft, target)), heroName(draft)) : 0;
  const dealt = realDamage(draft, target, damage); // 出す数字は、大ボスの守りを数えた実際のダメージ（GD 101 章）
  pushEvent(draft, { kind: "attack", ...contact(draft.player, target), attacker: "player", target: target.id, hit, damage: dealt });
  if (!hit) { pushLog(draft, evaded ? MESSAGES.evaded(name) : MESSAGES.playerMiss(name)); return; }
  pushLog(draft, MESSAGES.playerHit(name, dealt));
  damageEnemy(draft, rng, target, damage, draft.player);
  if (draft.status === "playing") afterStrike(draft, rng, draft.player, playerPower(draft).hp, heroName(draft), target, damage);
  extraStrikes(draft, rng, draft.player, target, damage);
  mirrorBack(draft, target, draft.player, damage);
}

/**
 * 当てたあとの追い打ち（GD 70 章）: 追い風の双剣は同じ相手にもう一度、旋風の戟は隣のほかの敵すべてに。どちらも与えたダメージの割合で、必ず当たる。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Player | Ally} unit 攻撃した者
 * @param {Monster} target 攻撃した相手
 * @param {number} damage 与えたダメージ
 */
function extraStrikes(draft, rng, unit, target, damage) {
  const again = specialAmount(unit.equipment, "doubleHit");
  const sweep = specialAmount(unit.equipment, "cleave");
  /** @type {[Monster, number, (enemy: string, n: number) => string][]} */
  const hits = [
    ...(again > 0 ? [/** @type {[Monster, number, typeof MESSAGES.doubleHit]} */ ([target, again, MESSAGES.doubleHit])] : []),
    ...(sweep > 0 ? draft.monsters.filter((m) => m !== target && (unit === draft.player ? aimable(m) : allyMayHit(m)) && !m.aloft && canReach(draft.map, unit, m)).map((m) => /** @type {[Monster, number, typeof MESSAGES.cleave]} */ ([m, sweep, MESSAGES.cleave])) : []),
  ];
  for (const [m, rate, text] of hits) sideDamage(draft, rng, unit, m, damage * rate, text, text === MESSAGES.doubleHit);
}

/**
 * 装備の追い打ち・反撃のダメージ（切り捨て、最低 1）。相手がもういなければ何もしない。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Player | Ally} unit 与える者
 * @param {Monster} m
 * @param {number} amount
 * @param {(enemy: string, damage: number) => string} text ログの文
 * @param {boolean} [again] 同じ相手への 2 発目か（演出でもう一度踏み込んで斬る。GD 80 章）
 */
function sideDamage(draft, rng, unit, m, amount, text, again = false) {
  if (draft.status !== "playing" || !draft.monsters.includes(m)) return;
  const damage = Math.max(1, Math.floor(amount));
  const dealt = realDamage(draft, m, damage);
  pushLog(draft, text(monsterName(m), dealt));
  pushEvent(draft, { kind: "damage", at: centerOf(m), target: m.id, amount: dealt, ...(again ? { again: { unit: unit === draft.player ? "player" : /** @type {Ally} */ (unit).id, ...contact(unit, m) } } : {}) });
  damageEnemy(draft, rng, m, damage, unit);
}

/**
 * 敵の特性「鏡の肌」: 攻撃した者へダメージの一部をはね返す（HP 1 で止まり、これでは倒れない）。持っていない・もう倒れた敵なら何もしない。
 * @param {GameState} draft
 * @param {Monster} m 攻撃された敵
 * @param {Player | Ally} unit 攻撃した者
 * @param {number} damage 与えたダメージ
 */
function mirrorBack(draft, m, unit, damage) {
  const rate = talentAmount(m, "mirror");
  if (rate === 0 || draft.status !== "playing" || !draft.monsters.includes(m)) return;
  const back = Math.min(unit.hp - 1, Math.max(1, Math.floor(damage * rate)));
  if (back <= 0) return;
  const isPlayer = unit === draft.player;
  pushLog(draft, TALENT_TEXT.mirror(isPlayer ? heroName(draft) : monsterName(/** @type {Ally} */ (unit)), back));
  pushEvent(draft, { kind: "attack", ...contact(m, unit), attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (unit).id, hit: true, damage: back });
  hurtParty(draft, unit, back);
}

/**
 * 仲間 ally が monsters[index] を攻撃する。rate は威力の倍率（後ろからの援護は ALLY_MOVE.supportRate。命中すれば最低 1）。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} ally
 * @param {number} index
 * @param {number} [rate]
 */
export function allyAttack(draft, rng, ally, index, rate = 1) {
  const target = draft.monsters[index];
  const back = parryAttack(draft, rng, target, ally, boosted(draft, allyPower(ally).atk), allyPower(ally).def);
  if (back !== null) { if (back > 0) hurtParty(draft, ally, back); return; }
  const roll = rollAttack(rng, boosted(draft, allyPower(ally).atk), monsterPower(target).def * defFactor(ally.equipment), hitChance(draft, ally));
  const evaded = roll.hit && rollEvade(draft, rng, target, ally);
  const hit = roll.hit && !evaded;
  const damage = hit ? rollCritical(draft, rng, ally, Math.max(1, Math.floor(roll.damage * rate * leadRate(draft) * strikeRate(ally.equipment, target, ally.hp / allyPower(ally).hp) * comboRate(draft, target))), monsterName(ally)) : 0;
  const dealt = realDamage(draft, target, damage);
  pushEvent(draft, { kind: "attack", ...contact(ally, target), attacker: ally.id, target: target.id, hit, damage: dealt });
  if (!hit) { pushLog(draft, evaded ? MESSAGES.evaded(monsterName(target)) : MESSAGES.allyMiss(monsterName(ally), monsterName(target))); return; }
  pushLog(draft, rate < 1 ? MESSAGES.allySupport(monsterName(ally), monsterName(target), dealt) : MESSAGES.allyHit(monsterName(ally), monsterName(target), dealt));
  damageEnemy(draft, rng, target, damage, ally);
  if (draft.status === "playing") afterStrike(draft, rng, ally, allyPower(ally).hp, monsterName(ally), target, damage);
  extraStrikes(draft, rng, ally, target, damage);
  mirrorBack(draft, target, ally, damage);
}

/**
 * 敵 m が target（プレイヤーか仲間）を攻撃する。プレイヤーの HP が 0 ならゲームオーバー、仲間なら離脱。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 * @param {Player | Ally} target
 */
export function enemyAttack(draft, rng, m, target) {
  const name = monsterName(m);
  const isPlayer = target === draft.player;
  const def = isPlayer ? playerPower(draft).def : allyPower(/** @type {Ally} */ (target)).def;
  const roll = rollAttack(rng, monsterPower(m).atk, def, hitChance(draft, m));
  const evaded = roll.hit && rollEvade(draft, rng, target, m);
  const hit = roll.hit && !evaded;
  const guard = guardRate(target.equipment, target.hp / unitPower(draft, target).hp);
  const damage = hit ? rollCritical(draft, rng, m, Math.max(1, Math.floor(roll.damage * guard)), name) : 0;
  if (evaded) pushLog(draft, MESSAGES.evaded(isPlayer ? heroName(draft) : monsterName(/** @type {Ally} */ (target))));
  pushEvent(draft, { kind: "attack", ...contact(m, target), attacker: m.id, target: isPlayer ? "player" : /** @type {Ally} */ (target).id, hit, damage });
  const allyName = isPlayer ? "" : monsterName(/** @type {Ally} */ (target));
  if (!hit) {
    if (!evaded) pushLog(draft, isPlayer ? MESSAGES.enemyMiss(name) : MESSAGES.enemyMissAlly(name, allyName));
    const counter = specialAmount(target.equipment, "counter"); // 軽業師の装束（GD 70 章）
    if (counter > 0) sideDamage(draft, rng, target, m, unitPower(draft, target).atk * counter, MESSAGES.counter);
    return;
  }
  pushLog(draft, isPlayer ? MESSAGES.enemyHit(name, damage) : MESSAGES.enemyHitAlly(name, allyName, damage));
  hurtParty(draft, target, damage);
  const back = thornsDamage(target.equipment, damage);
  if (back > 0 && draft.status === "playing" && draft.monsters.includes(m)) {
    pushLog(draft, MESSAGES.thorns(name, back));
    pushEvent(draft, { kind: "damage", at: centerOf(m), target: m.id, amount: back });
    damageEnemy(draft, rng, m, back, target);
  }
  const mirror = talentAmount(target, "mirror"); // 特性（GD 86 章）
  if (mirror > 0) sideDamage(draft, rng, target, m, damage * mirror, TALENT_TEXT.mirror);
  if (draft.monsters.includes(m)) leech(draft, m, damage, monsterPower(m).hp, name);
  if (draft.status === "playing") inflict(draft, rng, target.equipment, "bindBack", m);
}

/**
 * プレイヤーか仲間に damage を与える（スキルの眠りは覚める。不屈の護符なら HP 1 で耐えることがある）。プレイヤーの HP が 0 ならゲームオーバー、仲間なら離脱（墓が立ち、装備はそのまわりに落ちる）。
 * @param {GameState} draft
 * @param {Player | Ally} target
 * @param {number} damage
 */
export function hurtParty(draft, target, damage) {
  const maxHp = target === draft.player ? playerPower(draft).hp : allyPower(/** @type {Ally} */ (target)).hp;
  if (endures(target.equipment, target.hp, maxHp, damage)) {
    target.hp = 1;
    target.ail.sleep = 0;
    pushLog(draft, MESSAGES.endured(target === draft.player ? heroName(draft) : monsterName(/** @type {Ally} */ (target))));
    return;
  }
  target.hp = Math.max(0, target.hp - damage);
  target.ail.sleep = 0;
  if (target.hp > 0) return;
  if (target === draft.player) {
    if (reviveHero(draft)) return;
    draft.status = "dead";
    pushLog(draft, MESSAGES.playerDown(heroName(draft)));
    return;
  }
  const ally = /** @type {Ally} */ (target);
  if (riseAgain(draft, ally, maxHp, monsterName(ally))) return;
  draft.allies.splice(draft.allies.indexOf(ally), 1);
  buryAlly(draft, ally);
  draft.lost = [...lostAllies(draft), ally].slice(-WAYPOINTS.lostMax);
  draft.fallen = ally;
}

/**
 * 敵に damage を与え（スキルの眠りは覚める）、0 になったら倒す: 取り除き、倒した数を増やす。ボスならクリア。
 * それ以外はプレイヤーと（離脱していない）仲間全員が経験値を得て（expShare）、仲間判定をする。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} target
 * @param {number} damage
 * @param {Player | Ally} killer 倒した者
 */
export function damageEnemy(draft, rng, target, damage, killer) {
  damage = gateHit(draft, target, absorbHit(draft, target, damage));
  if (damage <= 0) return;
  target.hp = Math.max(0, target.hp - damage);
  target.ail.sleep = 0;
  if (target.hp > 0) return;
  const name = monsterName(target);
  if (riseAgain(draft, target, monsterPower(target).hp, name)) return;
  draft.monsters.splice(draft.monsters.indexOf(target), 1);
  draft.kills += 1;
  pushLog(draft, MESSAGES.defeat(name));
  const species = speciesById(target.species);
  pushEvent(draft, { kind: "defeat", at: centerOf(target), id: target.id, boss: species.boss === true, ...(species.boss ? { species: target.species, size: target.size ?? 1 } : {}) });
  if (species.boss) {
    draft.status = "cleared";
    pushLog(draft, MESSAGES.cleared(name));
    return;
  }
  if (target.home) midBossDown(draft, target);
  if (target.home && !draft.monsters.some((m) => m.home)) dropTreasure(draft, rng, target); // 分かれた中ボスは最後の 1 体が落とす
  if (target.nushi) dropAt(draft, target, NUSHI_GEAR[/** @type {keyof typeof NUSHI_GEAR} */ (species.lineage)].id); // ぬしの装備（GD 53 章）
  const lord = target.lair && lordInfo(target.species);
  if (lord) dropAt(draft, target, lord.gear); // ぬし専用モンスターの装備も（GD 91 章）
  harvest(draft, killer);
  const base = species.exp * target.level;
  gainExp(draft, rng, expShare(base, killer === draft.player));
  for (const ally of draft.allies) allyGainExp(draft, rng, ally, expShare(base, killer === ally));
  rollRecruit(draft, rng, target);
}

/** 倒した者の HP を少し回復する: 主人公の勝ちどき（パッシブ）と、暁の聖鎧 @param {GameState} draft @param {Player | Ally} killer */
function harvest(draft, killer) {
  const p = killer;
  const max = unitPower(draft, p).hp;
  const rate = passiveAmount(p, "harvest") + specialAmount(p.equipment, "killHeal");
  const amount = rate > 0 && p.hp > 0 ? Math.min(max - p.hp, Math.max(1, Math.floor(max * rate))) : 0;
  if (amount <= 0) return;
  p.hp += amount;
  pushEvent(draft, { kind: "heal", unit: p === draft.player ? "player" : /** @type {Ally} */ (p).id, amount });
}

/**
 * 仲間の攻撃とスキルの威力の倍率（主人公のパッシブの導き手と、誰かが着けた軍師の扇。なければ 1）。
 * @param {GameState} state
 * @returns {number}
 */
export function leadRate(state) {
  return 1 + passiveAmount(state.player, "lead") + partySpecial(state, "leadUp");
}

/**
 * 1 人が得る経験値 = floor(基本経験値 × 割合)、最低 EXP_SHARE.min。割合は倒した者なら killer、ほかは others（GD 5 章）。
 * @param {number} base 種族の経験値 × 敵 Lv
 * @param {boolean} isKiller
 * @returns {number}
 */
export function expShare(base, isKiller) {
  return Math.max(EXP_SHARE.min, Math.floor(base * (isKiller ? EXP_SHARE.killer : EXP_SHARE.others)));
}

/**
 * 中ボスが落とす物（data/midbosses.js の drops から重みで 1 つ。rng は 1 回進む。専用の中ボスでなければ落とさない）を倒れた場所に置く。埋まっていれば近くの空いた床。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
function dropTreasure(draft, rng, m) {
  const table = uniqueDrops(m);
  if (!table) return;
  const total = table.reduce((sum, d) => sum + d.weight, 0);
  let r = rng.float() * total;
  const drop = table.find((d) => (r -= d.weight) < 0) ?? table[table.length - 1];
  dropAt(draft, m, drop.id);
}

/** 倒れた m の場所か、近くの空いた床にアイテムを落とす @param {GameState} draft @param {Monster} m @param {string} kind */
function dropAt(draft, m, kind) {
  const at = dropCellNear(draft, m);
  if (!at) return;
  draft.items.push({ kind, x: at.x, y: at.y });
  pushLog(draft, MESSAGES.treasure(monsterName(m), itemById(kind).name));
}
