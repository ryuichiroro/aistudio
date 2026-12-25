// パッシブの効き目のうち戦いで効くもの（GD 47・158 章）: 勝ちどき、状態異常の敵への与ダメージ・被ダメージ、背水の守り、回復の量、回復攻撃、ぬし寄せ。量は data/passives.js（足し算で重なる）。
import { SYNERGY_RULES } from "../data/hero-synergy.js";
import { PASSIVE_LIMITS, passiveById } from "../data/passives.js";
import { passiveAmount, playerPower, specialAmount, unitPower } from "./effective.js";
import { isAiling } from "./skills.js";
import { pushEvent } from "./log.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./reduce.js").Player} Player */
/** @typedef {import("./monster.js").Ally} Ally */

/**
 * 主人公が敵に与えるダメージの倍率: 相手が状態異常なら 1 + 弱みを突くの合計（5 つで 1.5 倍）。主人公以外は 1。
 * @param {GameState} state
 * @param {object} attacker
 * @param {{ ail: import("./skills.js").Ailments }} target
 * @returns {number}
 */
export function ailHuntRate(state, attacker, target) {
  return attacker === state.player && isAiling(target) ? 1 + passiveAmount(state.player, "ailHunt") : 1;
}

/**
 * 主人公が敵から受けるダメージの倍率: 攻撃した敵が状態異常なら 1 − 乱れを見切るの合計（5 つで 0.5 倍。下限 PASSIVE_LIMITS.guardMin）。主人公以外は 1。
 * @param {GameState} state
 * @param {{ ail: import("./skills.js").Ailments }} attacker
 * @param {object} target
 * @returns {number}
 */
export function ailGuardRate(state, attacker, target) {
  return target === state.player && isAiling(attacker) ? guardRate(state.player) : 1;
}

/** 主人公の HP が、背水の働く割合（半分）以下か @param {GameState} state @returns {boolean} */
export const cornered = (state) => state.player.hp <= playerPower(state).hp * SYNERGY_RULES.brinkHp;

/** 背水で、主人公が敵の攻撃・技・予告した攻撃から受けるダメージに掛ける倍率（受ける前の HP で見る。主人公以外は 1） @param {GameState} state @param {object} target @returns {number} */
export const brinkGuardRate = (state, target) => (target === state.player && cornered(state) ? 1 - passiveSide(state.player, "brink") : 1);

/** 主人公が敵の通常の攻撃と技から受けるダメージの、パッシブの倍率（乱れを見切る × 背水） @param {GameState} state @param {{ ail: import("./skills.js").Ailments }} attacker @param {object} target @returns {number} */
export const heroGuardRate = (state, attacker, target) => ailGuardRate(state, attacker, target) * brinkGuardRate(state, target);

/** 乱れを見切るで、状態異常の敵から受けるダメージに掛ける倍率（下限まで） @param {object} player @returns {number} */
const guardRate = (player) => Math.max(PASSIVE_LIMITS.guardMin, 1 - passiveAmount(player, "ailGuard"));

/**
 * 主人公が今持っている分の、パッシブの効き目の合計（ステータスの表に出す量。GD 235 章）。下限と上限も入れた、実際に効く量。
 * ailGuard は減る割合、nushiCall は倍率、rhythm は縮むターン数、ほかは passiveAmount と同じ。
 * @param {{ passives?: string[] }} player
 * @param {string} id
 * @returns {number}
 */
export function passiveTotal(player, id) {
  const { effect } = passiveById(id);
  const amount = passiveAmount(player, effect);
  switch (effect) {
    case "ailGuard": return 1 - guardRate(player);
    case "nushiCall": return nushiCallRate({ player });
    case "rhythm": return amount > 0 ? SYNERGY_RULES.rhythmCut : 0;
    default: return amount;
  }
}

/**
 * パッシブの 2 つめの効果の合計（data/passives.js の side。GD 264 章）。
 * @param {{ passives?: string[] }} player
 * @param {import("../data/passives.js").PassiveEffect} effect
 * @returns {number}
 */
export function passiveSide(player, effect) {
  return (player.passives ?? []).map(passiveById).reduce((sum, p) => sum + (p.effect === effect ? p.side ?? 0 : 0), 0);
}

/**
 * 重ねられるだけそろえたときの効果の量（data/passives.js の full。GD 265 章）。そろっていなければ 0。
 * @param {{ passives?: string[] }} player
 * @param {import("../data/passives.js").PassiveEffect} effect
 * @returns {number}
 */
export function passiveFull(player, effect) {
  const mine = (player.passives ?? []).map(passiveById).filter((p) => p.effect === effect);
  return mine.length > 0 && mine.length >= mine[0].max ? mine[0].full ?? 0 : 0;
}

/** 体力をそろえた主人公が受ける回復に掛ける倍率（自然回復・食べ物・全回復・復活・休憩には使わない） @param {{ passives?: string[] }} player @returns {number} */
export const takenRate = (player) => 1 + passiveFull(player, "hp");

/** 早い治りで、主人公が使う回復の技とアイテムの量に掛ける倍率 @param {{ passives?: string[] }} player @returns {number} */
export const mendRate = (player) => 1 + passiveSide(player, "regen");

/**
 * 回復量: 元の量に、早い治り（主人公が使う回復の技とアイテム）と体力（主人公が受けるとき）を掛けて切り捨てる（どちらもなければ元の量の切り捨てのまま）。
 * @param {{ passives?: string[] }} player 主人公
 * @param {number} base 掛ける前の量
 * @param {object} unit 回復する者
 * @param {boolean} [mend] 早い治りが効くか（吸収・勝ちどき・仲間の技なら false）
 * @returns {number}
 */
export function healPower(player, base, unit, mend = true) {
  const rate = (mend ? mendRate(player) : 1) * (unit === player ? takenRate(player) : 1);
  return rate === 1 ? Math.floor(base) : Math.floor(base * rate + 1e-9);
}

/**
 * 回復攻撃: 主人公が与えたダメージの合計の割合だけ HP を回復する（切り捨て。最大 HP まで。上限は設けない。背水が働く間は 1.5 倍）。draft を書き換える。
 * @param {GameState} draft
 * @param {object} dealer 与えた者（主人公でなければ何もしない）
 * @param {number} damage 与えたダメージ
 * @param {number} maxHp 主人公の最大 HP
 */
export function leechHeal(draft, dealer, damage, maxHp) {
  const p = draft.player;
  if (dealer !== p || p.hp <= 0) return;
  const base = damage * passiveAmount(p, "leech");
  const amount = Math.min(maxHp - p.hp, healPower(p, passiveAmount(p, "brink") > 0 && cornered(draft) ? base * SYNERGY_RULES.brinkLeech + 1e-9 : base, p, false));
  if (amount <= 0) return;
  p.hp += amount;
  pushEvent(draft, { kind: "heal", unit: "player", amount });
}

/**
 * ぬし寄せの倍率: 1 + 合計（2 つで 3 倍。PASSIVE_LIMITS.nushiMax まで）。主寄せの香炉とは掛け算。
 * @param {{ player?: object }} state
 * @returns {number}
 */
export function nushiCallRate(state) {
  return state.player ? Math.min(PASSIVE_LIMITS.nushiMax, 1 + passiveAmount(state.player, "nushiCall")) : 1;
}

/** 倒した者の HP を少し回復する: 主人公の勝ちどき（パッシブ）と、暁の聖鎧。仲間が倒したら、勝ちどきは主人公の HP も少し回復する（GD 264 章） @param {GameState} draft @param {Player | Ally} killer */
export function harvest(draft, killer) {
  restore(draft, killer, passiveAmount(killer, "harvest") + specialAmount(killer.equipment, "killHeal"));
  if (killer !== draft.player) restore(draft, draft.player, passiveSide(draft.player, "harvest"));
}

/** HP を最大の rate だけ回復する（切り捨て、最低 1。倒れていれば何もしない） @param {GameState} draft @param {Player | Ally} unit @param {number} rate */
function restore(draft, unit, rate) {
  const max = unitPower(draft, unit).hp;
  const amount = rate > 0 && unit.hp > 0 ? Math.min(max - unit.hp, Math.max(1, healPower(draft.player, max * rate, unit, false))) : 0;
  if (amount <= 0) return;
  unit.hp += amount;
  pushEvent(draft, { kind: "heal", unit: unit === draft.player ? "player" : /** @type {Ally} */ (unit).id, amount });
}
