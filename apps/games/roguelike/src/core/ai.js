// 敵の行動（GD 7 章）: 見えている相手へ近づいて攻撃、いなければ部屋から部屋へ徘徊。
import { chebyshev } from "@kit/grid";
import { findPath } from "@kit/pathfinding";
import { randomPointInRoom } from "./dungeon.js";
import { canStep } from "./map.js";
import { canSee } from "./vision.js";
import { isOccupied, monsterAttack } from "./actions.js";

/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("./monster.js").Monster} Monster */
/** @typedef {import("@kit/rng").Rng} Rng */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * モンスター m の 1 回の行動。draft を書き換える。
 * @param {GameState} draft
 * @param {Rng} rng
 * @param {Monster} m
 */
export function monsterTurn(draft, rng, m) {
  const target = draft.player;
  if (canSee(draft.map, m, target)) {
    if (chebyshev(m, target) === 1 && canStep(draft.map, m, target)) {
      monsterAttack(draft, rng, m);
      return;
    }
    m.goal = { x: target.x, y: target.y };
  } else if (!m.goal || (m.goal.x === m.x && m.goal.y === m.y)) {
    m.goal = randomPointInRoom(rng, rng.pick(draft.map.rooms));
  }
  if (!stepToward(draft, m, m.goal)) m.goal = null;
}

/**
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ false。
 * @param {GameState} draft
 * @param {Monster} m
 * @param {Point} goal
 * @returns {boolean}
 */
function stepToward(draft, m, goal) {
  const path = findPath(m, goal, {
    canPass: (from, to) => canStep(draft.map, from, to) && ((to.x === goal.x && to.y === goal.y) || !isOccupied(draft, to)),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0])) return false;
  m.x = path[0].x;
  m.y = path[0].y;
  return true;
}
