// 目的地へ 1 歩近づく動き。1 マスの駒と、4 マスの大物（GD 51 章）。敵と仲間の行動（ai.js）から使う。
import { distanceField, findPath } from "@kit/pathfinding";
import { canReach, canStepBody, distance, sizeOf } from "./body.js";
import { canStep } from "./map.js";
import { isBlocked, isOccupied, occupancy } from "./units.js";
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/**
 * goal へ 1 歩進む。goal に誰かいても、その手前までの経路で考える。進めなければ（足止め中も）false。
 * @param {GameState} draft
 * @param {Point} unit 書き換える（x, y）
 * @param {Point} goal
 * @param {(next: Point) => boolean} [allow] 進む先を許すか（既定はすべて許す）
 * @returns {boolean}
 */
export function stepToward(draft, unit, goal, allow = () => true) {
  if ((/** @type {{ ail?: { bind: number } }} */ (unit)).ail?.bind) return false; // 足止め中は動けない
  if (sizeOf(unit) > 1) return bigStep(draft, unit, goal, allow);
  const { map } = draft;
  const taken = occupancy(draft);
  const path = findPath(unit, goal, {
    canPass: (from, to) => canStep(map, from, to) && (!taken(to) || (to.x === goal.x && to.y === goal.y)),
  });
  if (!path || path.length === 0 || isOccupied(draft, path[0]) || !allow(path[0])) return false;
  unit.x = path[0].x;
  unit.y = path[0].y;
  return true;
}

/**
 * 4 マスの大物が goal へ 1 歩近づく。体ごと通れる道だけを進み、goal に体を置けなければ（相手が立っている・通路の中など）、届く所のうちいちばん近い所を目指す。
 * @param {GameState} draft
 * @param {import("./body.js").Body} unit
 * @param {import("./body.js").Body} goal
 * @param {(p: Point) => boolean} allow 進んでよいか（左上のマスで調べる）
 * @returns {boolean} 進んだか
 */
function bigStep(draft, unit, goal, allow) {
  const { width, height } = draft.map;
  const size = sizeOf(unit);
  /** @param {Point} from @param {Point} to */
  const canPass = (from, to) => canStepBody(draft.map, { x: from.x, y: from.y, size }, to) && !isBlocked(draft, unit, to) && allow(to);
  const dist = distanceField(unit, { width, height, canPass });
  /** @type {Point} */
  let best = unit;
  let bestRank = Infinity;
  dist.forEach((d, i) => {
    if (d < 0) return;
    const body = { x: i % width, y: Math.floor(i / width), size };
    const exact = body.x === goal.x && body.y === goal.y;
    const rank = exact ? -1 : (canReach(draft.map, body, goal) ? 0 : distance(body, goal)) * width * height + d;
    if (rank < bestRank) { best = body; bestRank = rank; }
  });
  const next = findPath({ x: unit.x, y: unit.y }, { x: best.x, y: best.y }, { canPass })?.[0];
  if (!next) return false;
  unit.x = next.x;
  unit.y = next.y;
  return true;
}
