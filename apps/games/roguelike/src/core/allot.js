// 能力ポイントの割り振り（GD 172 章）。残りは Lv と振った数から決まるので、state には振った数だけを持つ。
import { ALLOT } from "../data/allot.js";
import { STAT_KEYS } from "../data/rules.js";
import { playerPower } from "./effective.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("../data/monsters.js").StatKey} StatKey */
/** @typedef {Partial<Record<StatKey, number>>} Allot 能力 → 振ったポイントの数 */

/**
 * まだ振っていないポイントの数。
 * @param {{ level: number, allot?: Allot }} player
 * @returns {number}
 */
export function pointsLeft(player) {
  const used = STAT_KEYS.reduce((sum, k) => sum + (player.allot?.[k] ?? 0), 0);
  return Math.max(0, (player.level - 1) * ALLOT.perLevel - used);
}

/**
 * その能力に 1 ポイント振れるか。
 * @param {{ level: number, allot?: Allot }} player
 * @param {StatKey} stat
 * @returns {boolean}
 */
export function canAllot(player, stat) {
  return STAT_KEYS.includes(stat) && pointsLeft(player) > 0 && (player.allot?.[stat] ?? 0) < ALLOT.cap;
}

/**
 * 残りをおまかせで振った結果（ALLOT.auto の比に近づける。上限まで振ったら残りは振らない）。
 * @param {{ level: number, allot?: Allot }} player
 * @returns {Allot}
 */
export function autoAllot(player) {
  const rate = /** @type {[StatKey, number][]} */ (Object.entries(ALLOT.auto));
  let allot = { ...player.allot };
  for (;;) {
    const open = rate.filter(([k]) => canAllot({ level: player.level, allot }, k)).sort(([a, x], [b, y]) => (allot[a] ?? 0) / x - (allot[b] ?? 0) / y);
    if (open.length === 0) return allot;
    allot = { ...allot, [open[0][0]]: (allot[open[0][0]] ?? 0) + 1 };
  }
}

/**
 * 2 つの割り振りを足す。
 * @param {Allot | undefined} a
 * @param {Allot | undefined} b
 * @returns {Allot}
 */
export function addAllot(a, b) {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, (a?.[k] ?? 0) + (b?.[k] ?? 0)]).filter(([, n]) => n !== 0));
}

/**
 * 残りを全部おまかせで振るときに足す分（なければ空）。
 * @param {{ level: number, allot?: Allot }} player
 * @returns {Allot}
 */
export function autoPlan(player) {
  const all = autoAllot(player);
  return Object.fromEntries(STAT_KEYS.map((k) => [k, (all[k] ?? 0) - (player.allot?.[k] ?? 0)]).filter(([, n]) => n !== 0));
}

/**
 * points をまとめて振れるか（1 つ以上あり、残りと上限を超えない）。
 * @param {{ level: number, allot?: Allot }} player
 * @param {Allot} points
 * @returns {boolean}
 */
export function canApply(player, points) {
  return points !== undefined && isAllot(points, player.level) && Object.values(points).some((n) => n > 0) && isAllot(addAllot(player.allot, points), player.level);
}

/**
 * points をまとめて振る（canApply のもの）。増えた最大 HP の分だけ HP も増える。draft を書き換える。
 * @param {GameState} draft
 * @param {Allot} points
 */
export function applyAllot(draft, points) {
  const before = playerPower(draft).hp;
  draft.player.allot = addAllot(draft.player.allot, points);
  draft.player.hp += playerPower(draft).hp - before;
}

/**
 * 途中セーブの値として正しいか（なくてもよい。上限と Lv の分を超えない）。
 * @param {unknown} v
 * @param {number} level
 * @returns {boolean}
 */
export function isAllot(v, level) {
  if (v === undefined) return true;
  if (v === null || typeof v !== "object" || Array.isArray(v)) return false;
  const counts = Object.entries(v);
  return counts.every(([k, n]) => STAT_KEYS.includes(/** @type {StatKey} */ (k)) && Number.isInteger(n) && n >= 0 && n <= ALLOT.cap)
    && counts.reduce((sum, [, n]) => sum + n, 0) <= (level - 1) * ALLOT.perLevel;
}
