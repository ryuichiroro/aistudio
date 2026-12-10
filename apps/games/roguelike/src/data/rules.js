// 能力値・個体値・戦闘・出現の数値（GD 3, 5〜7 章）。調整はここだけで行う。

/** 能力の並び @type {readonly import("./monsters.js").StatKey[]} */
export const STAT_KEYS = Object.freeze(/** @type {const} */ (["hp", "atk", "def", "spd"]));

/** プレイヤーの能力（GD 5 章）。個体値は全能力この値で固定 */
export const PLAYER = Object.freeze({
  name: "あなた",
  base: Object.freeze({ hp: 20, atk: 5, def: 3, spd: 5 }),
  growth: Object.freeze({ hp: 4, atk: 1, def: 1, spd: 0.5 }),
  iv: 8,
  startLevel: 1,
});

/** 能力値の式の個体値補正 floor(iv × (L + levelOffset) / divisor) */
export const IV_BONUS = Object.freeze({ levelOffset: 5, divisor: 20 });

/** 個体値の範囲（両端を含む） */
export const IV_RANGE = Object.freeze({ min: 0, max: 15 });

/** 色違い: 出現率と個体値の下限 */
export const SHINY = Object.freeze({ rate: 1 / 64, ivMin: 8 });

/** ランク（個体値の合計の下限、上から順に判定） */
export const RANKS = Object.freeze([
  Object.freeze({ rank: "S", min: 52 }),
  Object.freeze({ rank: "A", min: 42 }),
  Object.freeze({ rank: "B", min: 30 }),
  Object.freeze({ rank: "C", min: 18 }),
  Object.freeze({ rank: "D", min: 0 }),
]);

/** 戦闘（GD 7 章）: 命中率、ダメージ = max(min, round((攻 × atkScale − 防) × 乱数[varianceMin, varianceMax))) */
export const COMBAT = Object.freeze({ hitRate: 0.95, atkScale: 1.3, varianceMin: 0.875, varianceMax: 1.125, minDamage: 1 });

/** 素早さがプレイヤーのこの倍率以上なら 1 ターンに 2 回行動（GD 3 章） */
export const DOUBLE_ACTION_RATIO = 1.5;

/** 敵の出現（GD 6.1）: 入場時の数、追加の間隔（ターン）、上限、Lv の振れ幅、最低 Lv、置き場所を探す回数 */
export const SPAWN = Object.freeze({ initial: 5, interval: 40, max: 8, levelSpread: 1, minLevel: 1, placeAttempts: 30 });

/** 視界（GD 4 章）: 通路で見える距離 */
export const VISION = Object.freeze({ corridorRadius: 1 });

/** ログに残す行数（表示は TEXT 側で最新数行） */
export const LOG_LIMIT = 50;
