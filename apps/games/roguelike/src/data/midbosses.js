// 中ボスの候補（GD 24 章）: 4.1 の中ボス（その階の種族の強化版）と専用の中ボス 3 体。階に合うものから重みでゲームの乱数で選ぶ。
// 種族の能力値・絵・専用スキルは data/monsters.js・data/sprites・data/skills.js（LEARNSETS の fixed）。

/** @typedef {"split" | "summon" | "blink"} MidBossStyle split: HP が減ると分裂 / summon: 数ターンごとに手下を呼ぶ / blink: 離れて撃ち、近づかれるとワープ */
/**
 * 専用の中ボス。floors 出てくる階、weight 選ばれる重み、line 気づいたときの台詞、drops 落とす物（id と重み）。
 * split: splitAt 最大 HP のこの割合以下で 2 体に分かれる（1 回だけ）。summon: interval ターンごと、minions 体まで手下を呼ぶ。
 * blink: cooldown ターンに 1 回まで、隣に来た相手から持ち場の近くの遠いマスへワープする
 * @typedef {Readonly<{ species: string, style: MidBossStyle, floors: Readonly<{ min: number, max: number }>, weight: number, line: string,
 *   drops: readonly Readonly<{ id: string, weight: number }>[], splitAt?: number, interval?: number, minions?: number, cooldown?: number }>} UniqueMidBoss
 */

/** 4.1 の中ボス（その階の種族の強化版）の重み */
export const NORMAL_MIDBOSS_WEIGHT = 3;

/** @type {readonly UniqueMidBoss[]} */
export const UNIQUE_MIDBOSSES = Object.freeze([
  Object.freeze({
    species: "wakaremochi", style: "split", floors: Object.freeze({ min: 1, max: 3 }), weight: 2, splitAt: 0.5,
    line: "ぺたり。ちぎっても　ちぎっても　もちはもち……",
    drops: Object.freeze([Object.freeze({ id: "fruit", weight: 3 }), Object.freeze({ id: "ironmail", weight: 2 }), Object.freeze({ id: "talisman", weight: 1 })]),
  }),
  Object.freeze({
    species: "yobigane", style: "summon", floors: Object.freeze({ min: 2, max: 4 }), weight: 2, interval: 5, minions: 3,
    line: "ごぉん……　ごぉん……　来たれ、来たれ",
    drops: Object.freeze([Object.freeze({ id: "pendant", weight: 3 }), Object.freeze({ id: "incense", weight: 2 }), Object.freeze({ id: "dragonmail", weight: 1 })]),
  }),
  Object.freeze({
    species: "yuragi", style: "blink", floors: Object.freeze({ min: 3, max: 4 }), weight: 2, cooldown: 4,
    line: "ゆらり。つかまえられるものなら……",
    drops: Object.freeze([Object.freeze({ id: "thunderspear", weight: 3 }), Object.freeze({ id: "starsplitter", weight: 2 }), Object.freeze({ id: "dagger", weight: 1 })]),
  }),
]);

/**
 * 種族が専用の中ボスならその設定、そうでなければ null。
 * @param {string} species
 * @returns {UniqueMidBoss | null}
 */
export function uniqueMidBoss(species) {
  return UNIQUE_MIDBOSSES.find((u) => u.species === species) ?? null;
}
