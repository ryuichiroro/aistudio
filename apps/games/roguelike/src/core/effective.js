// 装備と一時的な効果を足した能力値（GD 5 章・9.1）。戦闘・表示はここを通す。state を変えない。
import { EQUIP_SLOTS } from "../data/rules.js";
import { itemById } from "../data/items.js";
import { playerStats } from "./stats.js";
import { monsterStats } from "./monster.js";
import { withWrath } from "./talents.js";
import { passiveById } from "../data/passives.js";
import { bossInfo } from "../data/bosses.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("./stats.js").Stats} Stats */
/** @typedef {import("./equipment.js").Equipment} Equipment */
/** @typedef {import("../data/items.js").Special} Special */

/**
 * 装備の補正の合計（攻撃・防御・最大 HP・速さ・運）。
 * @param {Equipment} equipment
 * @returns {Stats}
 */
export function equipBonus(equipment) {
  const out = { atk: 0, def: 0, hp: 0, spd: 0, luk: 0 };
  for (const slot of EQUIP_SLOTS) {
    const kind = equipment[slot];
    if (!kind) continue;
    const bonus = itemById(kind).bonus;
    out.atk += bonus?.atk ?? 0;
    out.def += bonus?.def ?? 0;
    out.hp += bonus?.hp ?? 0;
    out.spd += bonus?.spd ?? 0;
    out.luk += bonus?.luk ?? 0;
  }
  return out;
}

/**
 * 着けているアクセサリの特殊効果の量（着けていなければ 0）。
 * @param {Equipment} equipment
 * @param {Special} special
 * @returns {number}
 */
export function specialAmount(equipment, special) {
  let best = 0;
  for (const slot of EQUIP_SLOTS) {
    const kind = equipment[slot];
    if (!kind) continue;
    const item = itemById(kind);
    if (item.special === special) best = Math.max(best, item.amount);
  }
  return best;
}

/**
 * 主人公のパッシブの効果の量の合計（なければ 0。仲間と敵は持たない）。
 * @param {object} unit
 * @param {import("../data/passives.js").PassiveEffect} effect
 * @returns {number}
 */
export function passiveAmount(unit, effect) {
  const ids = "passives" in unit ? /** @type {string[] | undefined} */ (unit.passives) ?? [] : [];
  return ids.map(passiveById).reduce((sum, p) => sum + (p.effect === effect ? p.amount : 0), 0);
}

/**
 * パッシブの補正（攻撃・防御・最大 HP の割合と、幸運で増える運、盾の心得で防御から足す攻撃）を入れた能力値（切り捨て）。
 * @param {Stats} stats
 * @param {string[]} [passives]
 * @returns {Stats}
 */
export function withPassives(stats, passives) {
  if (!passives || passives.length === 0) return stats;
  const up = (/** @type {"atk" | "def" | "hp"} */ k) => Math.floor(stats[k] * (1 + passiveAmount({ passives }, k)) + 1e-9);
  const def = up("def");
  return { ...stats, hp: up("hp"), atk: up("atk") + Math.floor(def * passiveAmount({ passives }, "shieldcraft") + 1e-9), def, luk: stats.luk + passiveAmount({ passives }, "fortune") };
}

/**
 * プレイヤーの能力値（装備・パッシブとスキルの能力アップの補正込み。奮い立ちは含めない）。
 * @param {GameState} state
 * @returns {Stats}
 */
export function playerPower(state) {
  const p = state.player;
  return withBuff(withPassives(withBonus(playerStats(p.level, p.luckUp, p.allot), p.equipment), p.passives), p.buff);
}

/**
 * 仲間の能力値（装備・特性の逆鱗・スキルの能力アップの補正込み。奮い立ちは含めない）。
 * @param {Ally} ally
 * @returns {Stats}
 */
export function allyPower(ally) {
  return withBuff(withWrath(withBonus(monsterStats(ally), ally.equipment), ally), ally.buff);
}

/**
 * 敵の能力値（特性の逆鱗とスキルの能力アップと、燭台のボスの守りの補正込み）。
 * @param {import("./monster.js").Monster} m
 * @returns {Stats}
 */
export function monsterPower(m) {
  const stats = withBuff(withWrath(monsterStats(m), m), m.buff);
  const ward = m.ward ? (bossInfo(m.species)?.ward ?? 0) * m.ward : 0; // 燭台のボスは消えている燭台ごとに守りが上がる（GD 25 章）
  return ward > 0 ? { ...stats, def: Math.round(stats.def * (1 + ward)) } : stats;
}

/**
 * 攻撃に使う値: 攻撃 × 奮い立ちの倍率（効いている間だけ）。
 * @param {GameState} state
 * @param {number} atk
 * @returns {number}
 */
export function boosted(state, atk) {
  return state.boost && state.boost.turns > 0 ? atk * state.boost.rate : atk;
}

/**
 * パーティ（自分と仲間）の誰かが着けている特殊効果の量（いちばん大きいもの。なければ 0）。
 * @param {GameState} state
 * @param {Special} special
 * @returns {number}
 */
export function partySpecial(state, special) {
  return Math.max(specialAmount(state.player.equipment, special), ...state.allies.map((a) => specialAmount(a.equipment, special)));
}

/**
 * 能力アップの倍率を掛ける（切り捨て）。
 */
function withBuff(/** @type {Stats} */ stats, /** @type {import("./skills.js").Buff | null} */ buff) {
  return buff ? { ...stats, atk: Math.floor(stats.atk * buff.atk), def: Math.floor(stats.def * buff.def) } : stats;
}

/**
 * 装備の補正を足した能力値。
 * @param {Stats} stats
 * @param {Equipment} equipment
 * @returns {Stats}
 */
export function withBonus(stats, equipment) {
  const bonus = equipBonus(equipment);
  return { ...stats, hp: stats.hp + bonus.hp, atk: stats.atk + bonus.atk, def: Math.max(0, stats.def + bonus.def), spd: Math.max(1, stats.spd + bonus.spd), luk: stats.luk + bonus.luk };
}

/**
 * 駒（プレイヤー・仲間・敵）の能力値。どれかは state の中の位置で見分ける。
 * @param {GameState} state
 * @param {import("./reduce.js").Player | Ally | import("./monster.js").Monster} unit
 * @returns {Stats}
 */
export function unitPower(state, unit) {
  if (unit === state.player) return playerPower(state);
  if (state.allies.includes(/** @type {Ally} */ (unit))) return allyPower(/** @type {Ally} */ (unit));
  return monsterPower(/** @type {import("./monster.js").Monster} */ (unit));
}
