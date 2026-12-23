// パッシブの効き目のうち戦いで効くもの（GD 47・158 章）: 勝ちどき、 状態異常の敵への与ダメージ・被ダメージ、回復攻撃、ぬし寄せ。量は data/passives.js（足し算で重なる）。
import { SYNERGY_RULES } from "../data/hero-synergy.js";
import { PASSIVE_LIMITS, passiveById } from "../data/passives.js";
import { passiveAmount, specialAmount, unitPower } from "./effective.js";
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
 * 回復攻撃: 主人公が与えたダメージの合計の割合だけ HP を回復する（切り捨て。最大 HP まで。上限は設けない）。draft を書き換える。
 * @param {GameState} draft
 * @param {object} dealer 与えた者（主人公でなければ何もしない）
 * @param {number} damage 与えたダメージ
 * @param {number} maxHp 主人公の最大 HP
 */
export function leechHeal(draft, dealer, damage, maxHp) {
  const p = draft.player;
  if (dealer !== p || p.hp <= 0) return;
  const amount = Math.min(maxHp - p.hp, Math.floor(damage * passiveAmount(p, "leech")));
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

/** 倒した者の HP を少し回復する: 主人公の勝ちどき（パッシブ）と、暁の聖鎧 @param {GameState} draft @param {Player | Ally} killer */
export function harvest(draft, killer) {
  const p = killer;
  const max = unitPower(draft, p).hp;
  const rate = passiveAmount(p, "harvest") + specialAmount(p.equipment, "killHeal");
  const amount = rate > 0 && p.hp > 0 ? Math.min(max - p.hp, Math.max(1, Math.floor(max * rate))) : 0;
  if (amount <= 0) return;
  p.hp += amount;
  pushEvent(draft, { kind: "heal", unit: p === draft.player ? "player" : /** @type {Ally} */ (p).id, amount });
}
