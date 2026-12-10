// 敵と仲間の行動（GD 7・10 章）。共通部分: 見えている相手から最も近いものを選び、隣なら攻撃、でなければ @kit/pathfinding で近づく。
import { chebyshev } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { ALLY } from "../data/rules.js";
import { randomPointInRoom } from "./dungeon.js";
import { canStep } from "./map.js";
import { canSee } from "./vision.js";
import { isOccupied } from "./units.js";
import { allyAttack, enemyAttack } from "./actions.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("./monster.js").Ally} Ally */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * 敵 m の 1 回の行動。見えているプレイヤーか仲間のうち最も近い相手へ向かって攻撃し、いなければ部屋から部屋へ徘徊する。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function enemyTurn(draft, rng, m) {
  const target = nearestVisible(draft, m, [draft.player, ...draft.allies]);
  if (target) {
    if (approach(draft, m, target, () => enemyAttack(draft, rng, m, target))) return;
    m.goal = { x: target.x, y: target.y };
  } else if (!m.goal || (m.goal.x === m.x && m.goal.y === m.y)) {
    m.goal = randomPointInRoom(rng, rng.pick(draft.map.rooms));
  }
  if (!stepToward(draft, m, m.goal)) m.goal = null;
}

/**
 * 仲間 a の 1 回の行動。プレイヤーから keepDistance より離れていれば追従を優先し、
 * そうでなければ engageRange 以内の見えている敵のうち最も近いものへ向かって攻撃する。どちらもなければその場で待つ。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Ally} a
 */
export function allyTurn(draft, rng, a) {
  if (chebyshev(a, draft.player) > ALLY.keepDistance) {
    stepToward(draft, a, draft.player);
    return;
  }
  const near = draft.monsters.filter((m) => chebyshev(a, m) <= ALLY.engageRange);
  const foe = nearestVisible(draft, a, near);
  if (!foe) return;
  if (!approach(draft, a, foe, () => allyAttack(draft, rng, a, draft.monsters.indexOf(foe)))) stepToward(draft, a, foe);
}

/**
 * candidates のうち from から見えていて最も近いもの（同じ距離なら並びの先）。いなければ null。
 * @template {Point} T
 * @param {GameState} draft
 * @param {Point} from
 * @param {T[]} candidates
 * @returns {T | null}
 */
export function nearestVisible(draft, from, candidates) {
  /** @type {T | null} */
  let best = null;
  for (const c of candidates) {
    if (best && chebyshev(from, c) >= chebyshev(from, best)) continue;
    if (canSee(draft.map, from, c)) best = c;
  }
  return best;
}

/**
 * target が隣で角に阻まれていなければ attack を呼んで true。そうでなければ何もせず false。
 * @param {GameState} draft
 * @param {Point} unit
 * @param {Point} target
 * @param {() => void} attack
 * @returns {boolean}
 */
function approach(draft, unit, target, attack) {
  if (chebyshev(unit, target) !== 1 || !canStep(draft.map, unit, target)) return false;
  attack();
  return true;
}

/**
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ false。
 * @param {GameState} draft
 * @param {Point} unit 書き換える（x, y）
 * @param {Point} goal
 * @returns {boolean}
 */
export function stepToward(draft, unit, goal) {
  const path = findPath(unit, goal, {
    canPass: (from, to) => canStep(draft.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(draft, to)),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0])) return false;
  unit.x = path[0].x;
  unit.y = path[0].y;
  return true;
}
