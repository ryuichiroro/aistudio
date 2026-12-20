// 能力値・個体値・ランク・色違い（GD 5 章, 6.2, 6.3）。
import { ALLOT } from "../data/allot.js";
import { GROWTH_RATE, IV_BONUS, IV_RANGE, LUCK, PLAYER, RANKS, SHINY, STAT_KEYS } from "../data/rules.js";

/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("../data/monsters.js").StatKey} StatKey */
/** @typedef {Record<StatKey, number>} Stats */

/**
 * 1 つの能力値: 基礎 + floor(成長率 × (L − 1)) + floor(個体値 × (L + 5) / 20)。
 * @param {number} base
 * @param {number} growth
 * @param {number} iv
 * @param {number} level
 * @returns {number}
 */
export function statValue(base, growth, iv, level) {
  return base + Math.floor(growth * (level - 1)) + Math.floor((iv * (level + IV_BONUS.levelOffset)) / IV_BONUS.divisor);
}

/**
 * 全部の能力をまとめて計算する。成長率には GROWTH_RATE と、あればクラスの倍率 rate（GD 157 章）を掛ける。
 * @param {{ base: Readonly<Stats>, growth: Readonly<Stats> }} kind 種族またはプレイヤーの定義
 * @param {Readonly<Stats>} ivs
 * @param {number} level
 * @param {Readonly<Stats>} [rate] 成長率に掛ける倍率（クラス）
 * @returns {Stats}
 */
export function computeStats(kind, ivs, level, rate) {
  const out = /** @type {Stats} */ ({});
  for (const k of STAT_KEYS) out[k] = statValue(kind.base[k], kind.growth[k] * GROWTH_RATE[k] * (rate?.[k] ?? 1) + 1e-9, ivs[k], level);
  return out;
}

/**
 * プレイヤーの能力値（個体値は固定）。
 * @param {number} level
 * @param {number} [luckUp] レベルアップで運が余分に伸びた分（GD 60 章）
 * @param {import("./allot.js").Allot} [allot] 能力ポイントを振った数（GD 172 章）
 * @returns {Stats}
 */
export function playerStats(level, luckUp = 0, allot = {}) {
  const stats = computeStats(PLAYER, uniformIvs(PLAYER.iv), level);
  for (const k of STAT_KEYS) stats[k] += (allot[k] ?? 0) * ALLOT.gain[k];
  return { ...stats, luk: stats.luk + luckUp };
}

/**
 * レベルが 1 上がったときに、決まった伸びのほかに運が上がる量（LUCK.growth）。rng は 1 回進む。
 * @param {Rng} rng
 * @returns {number}
 */
export function rollLuckUp(rng) {
  let r = rng.float();
  for (const g of LUCK.growth) { r -= g.rate; if (r < 0) return g.up; }
  return 0;
}

/**
 * 全能力が同じ値の個体値。
 * @param {number} value
 * @returns {Stats}
 */
export function uniformIvs(value) {
  const out = /** @type {Stats} */ ({});
  for (const k of STAT_KEYS) out[k] = value;
  return out;
}

/**
 * 出現時の個体値。通常は各能力 0〜15、色違いは 8〜15 の一様乱数。tries 回振って、能力ごとにいちばん高いものを取る（中ボスは MIDBOSS.ivTries 回。GD 110 章）。素早さだけは 1 回（2 回行動が増えすぎないように）。rng は振った数だけ進む。
 * @param {Rng} rng
 * @param {boolean} shiny
 * @param {number} [tries]
 * @returns {Stats}
 */
export function rollIvs(rng, shiny, tries = 1) {
  const min = shiny ? SHINY.ivMin : IV_RANGE.min;
  const out = /** @type {Stats} */ ({});
  for (const k of STAT_KEYS) out[k] = Math.max(...Array.from({ length: k === "spd" ? 1 : tries }, () => rng.int(min, IV_RANGE.max)));
  return out;
}

/**
 * 色違いかを SHINY.rate × scale で決める。rng は 1 回進む。
 * @param {Rng} rng
 * @param {number} [scale] 出現率の倍率
 * @returns {boolean}
 */
export function rollShiny(rng, scale = 1) {
  return rng.chance(SHINY.rate * scale);
}

/**
 * 個体値の合計。
 * @param {Readonly<Stats>} ivs
 * @returns {number}
 */
export function ivTotal(ivs) {
  return STAT_KEYS.reduce((sum, k) => sum + ivs[k], 0);
}

/**
 * 個体値の合計からランク（SS〜D）。
 * @param {Readonly<Stats>} ivs
 * @returns {string}
 */
export function rankOf(ivs) {
  const total = ivTotal(ivs);
  const found = RANKS.find((r) => total >= r.min);
  return found ? found.rank : RANKS[RANKS.length - 1].rank;
}

/** @typedef {"ss"} AuraKind 専用のオーラの種類（見た目は data/ss-aura.js） */

/**
 * ランクに付く専用のオーラ。SS のときだけ付く（GD 191 章）。盤面・カード・図鑑の判定はこれだけを使う。
 * @param {string | null} rank
 * @returns {AuraKind | null}
 */
export function auraOf(rank) {
  return rank === RANKS[0].rank ? "ss" : null;
}

/**
 * S ランク以上か（S と SS）。
 * @param {Readonly<Stats>} ivs
 * @returns {boolean}
 */
export function isTopRank(ivs) {
  return ["S", "SS"].includes(rankOf(ivs));
}
